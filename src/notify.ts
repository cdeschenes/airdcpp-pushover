import type { APISocket } from 'airdcpp-apisocket';
import type { PushoverClient, PushoverPriority } from './transport/Pushover';
import { applyQuietHours } from './quietHours';
import type { Session } from './types';

export interface NotifyContext {
  socket: APISocket;
  pushover: PushoverClient;
  getSetting: (key: string) => any;
}

// Returns true if there is at least one active web/HTTP session attached.
// We treat the calling extension's own session as "not a user", so it's
// excluded by the user_agent filter (extensions report "airdcpp-extension/...").
export const hasActiveWebSession = async (socket: APISocket): Promise<boolean> => {
  try {
    const sessions = await socket.get('sessions') as Session[];
    return sessions.some(
      (s) => !s.user_agent || !/^airdcpp-extension/i.test(s.user_agent),
    );
  } catch {
    // If we can't determine — fail safe: assume idle so the user gets the alert.
    return false;
  }
};

export interface SendOpts {
  title: string;
  message: string;
  priority: PushoverPriority;
  url?: string;
  url_title?: string;
}

export const sendNotification = async (
  ctx: NotifyContext,
  opts: SendOpts,
): Promise<void> => {
  const start = (ctx.getSetting('quiet_hours_start') as string) || '';
  const end = (ctx.getSetting('quiet_hours_end') as string) || '';
  const priority = applyQuietHours(opts.priority, start, end);

  const baseUrl = (ctx.getSetting('web_ui_url') as string) || '';
  const url = opts.url || (baseUrl ? baseUrl : undefined);

  await ctx.pushover.send({
    title: opts.title,
    message: opts.message,
    priority,
    url,
    url_title: opts.url_title || (url ? 'Open AirDC++' : undefined),
  });
};
