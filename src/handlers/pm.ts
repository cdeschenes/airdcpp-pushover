import type { APISocket } from 'airdcpp-apisocket';
import { PmMode } from '../settings';
import type { ChatMessage, SessionId } from '../types';
import type { Coalescer } from '../coalesce';
import { hasActiveWebSession, NotifyContext } from '../notify';

export const createPmHandler = (
  ctx: NotifyContext,
  coalescer: Coalescer,
) => {
  return async (message: ChatMessage, sessionId: SessionId) => {
    const mode = ctx.getSetting('pm_mode') as PmMode;
    if (mode === PmMode.OFF) return;

    // Suppress messages we sent ourselves
    if (message.from?.flags?.includes('self')) return;

    if (mode === PmMode.WHEN_IDLE && (await hasActiveWebSession(ctx.socket))) return;

    const sender = message.from?.nick || 'Unknown';
    coalescer.push(`pm:${sessionId}`, message.text, {
      title: `PM from ${sender}`,
      sender,
      priority: 0,
    });
  };
};
