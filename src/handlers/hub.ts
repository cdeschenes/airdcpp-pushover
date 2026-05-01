import { HubMessageMode } from '../settings';
import type { ChatMessage, Hub, SessionId } from '../types';
import type { Coalescer } from '../coalesce';
import type { AsyncTTLCache } from '../sessionCache';
import { hasActiveWebSession, NotifyContext } from '../notify';

export const createHubMessageHandler = (
  ctx: NotifyContext,
  coalescer: Coalescer,
  hubCache: AsyncTTLCache<Hub>,
) => {
  return async (message: ChatMessage, sessionId: SessionId) => {
    const mode = ctx.getSetting('hub_message_mode') as HubMessageMode;
    if (mode === HubMessageMode.OFF) return;

    if (message.from?.flags?.includes('self')) return;
    // Bots are usually noisy hub services — skip
    if (message.from?.flags?.includes('bot')) return;

    const isMention = !!message.has_mention;

    if (mode === HubMessageMode.MENTIONS_ONLY && !isMention) return;

    if (mode === HubMessageMode.WHEN_IDLE && (await hasActiveWebSession(ctx.socket))) {
      return;
    }

    let hubName = `hub ${sessionId}`;
    try {
      const hub = await hubCache.get(sessionId);
      hubName = hub.identity?.name || hub.hub_url || hubName;
    } catch {
      // fall through
    }

    const sender = message.from?.nick || 'Unknown';
    const titlePrefix = isMention ? 'Mention' : 'Hub chat';
    coalescer.push(`hub:${sessionId}:${sender}`, `${sender}: ${message.text}`, {
      title: `${titlePrefix} in ${hubName}`,
      sender,
      priority: isMention ? 1 : 0,
    });
  };
};
