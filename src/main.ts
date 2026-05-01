import type { APISocket } from 'airdcpp-apisocket';
import type { ExtensionEntryData } from 'airdcpp-extension';
import SettingsManager from 'airdcpp-extension-settings';

import { SettingDefinitions } from './settings';
import { createPushoverClient } from './transport/Pushover';
import { createCoalescer, CoalescedMessage } from './coalesce';
import { createSessionCache } from './sessionCache';
import { sendNotification, NotifyContext } from './notify';

import { createPmHandler } from './handlers/pm';
import { createHubMessageHandler } from './handlers/hub';
import { createBundleStatusHandler } from './handlers/bundle';
import { createHubStateHandler } from './handlers/hubState';
import { createSystemEventHandler } from './handlers/systemEvent';

import type { Hub } from './types';

const CONFIG_VERSION = 1;

export default function init(socket: APISocket, extension: ExtensionEntryData) {
  const settings = SettingsManager(socket, {
    extensionName: extension.name,
    configFile: extension.configPath + 'config.json',
    configVersion: CONFIG_VERSION,
    definitions: SettingDefinitions,
  });

  const pushover = createPushoverClient({
    getToken: () => settings.getValue('pushover_token') as string,
    getUser: () => settings.getValue('pushover_user') as string,
    logger: socket.logger,
  });

  const ctx: NotifyContext = {
    socket,
    pushover,
    getSetting: settings.getValue,
  };

  // Coalescer emits one Pushover per source per window
  const coalescer = createCoalescer(
    (msg: CoalescedMessage) => {
      const lines = msg.lines;
      const body = lines.length === 1 ? lines[0] : lines.join('\n');
      sendNotification(ctx, {
        title: msg.title,
        message: body,
        priority: msg.priority,
      }).catch((err) =>
        socket.logger.warn(`Coalescer emit failed: ${(err as Error).message}`),
      );
    },
    () => Number(settings.getValue('min_message_interval_seconds')) || 0,
  );

  const hubCache = createSessionCache<Hub>((id) => socket.get(`hubs/${id}`) as Promise<Hub>);

  const pmHandler = createPmHandler(ctx, coalescer);
  const hubMsgHandler = createHubMessageHandler(ctx, coalescer, hubCache);
  const bundleStatusHandler = createBundleStatusHandler(ctx);
  const hubStateHandler = createHubStateHandler(ctx);
  const systemEventHandler = createSystemEventHandler(ctx);

  const subscriptions: Array<() => void> = [];
  const subscribe = async <T extends (...args: any[]) => any>(
    apiSection: string,
    listenerName: string,
    callback: T,
  ) => {
    try {
      const removeListener = await socket.addListener(apiSection, listenerName, callback);
      subscriptions.push(removeListener);
      socket.logger.verbose(`Subscribed to ${apiSection}/${listenerName}`);
    } catch (err) {
      socket.logger.error(`Failed to subscribe to ${apiSection}/${listenerName}: ${(err as Error).message}`);
    }
  };

  const handleTestToggle = async () => {
    if (!settings.getValue('send_test_notification')) return;
    await sendNotification(ctx, {
      title: 'AirDC++ Pushover test',
      message: `Test notification from ${extension.name} v${process.env.EXTENSION_VERSION || ''}`.trim(),
      priority: 0,
    });
    // Reset the toggle so it acts like a button
    try {
      await settings.setValue('send_test_notification', false);
    } catch (err) {
      socket.logger.warn(`Could not reset test toggle: ${(err as Error).message}`);
    }
  };

  extension.onStart = async (_sessionInfo: any) => {
    settings.onValuesUpdated = (updated: Record<string, unknown>) => {
      if ('send_test_notification' in updated) {
        handleTestToggle().catch((err) =>
          socket.logger.warn(`Test notification failed: ${(err as Error).message}`),
        );
      }
    };

    await settings.load();
    socket.logger.info('airdcpp-pushover settings loaded');

    await Promise.all([
      subscribe('private_chat', 'private_chat_message', pmHandler),
      subscribe('hubs', 'hub_message', hubMsgHandler),
      subscribe('queue', 'queue_bundle_status', bundleStatusHandler),
      subscribe('hubs', 'hub_updated', hubStateHandler),
      subscribe('events', 'event_message', systemEventHandler),
    ]);
  };

  extension.onStop = () => {
    coalescer.flushAll();
    for (const remove of subscriptions) {
      try { remove(); } catch { /* ignore */ }
    }
    subscriptions.length = 0;
    hubCache.clear();
  };
}
