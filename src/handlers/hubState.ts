import type { Hub } from '../types';
import { sendNotification, NotifyContext } from '../notify';

// Track the last connect_state per hub id so we only notify on transitions,
// not on every hub_updated event (which can fire for unrelated metadata).
export const createHubStateHandler = (ctx: NotifyContext) => {
  const lastState = new Map<number, string>();

  return async (hub: Hub) => {
    if (!ctx.getSetting('hub_state_mode')) return;
    if (!hub.connect_state) return;

    const prev = lastState.get(hub.id);
    const next = hub.connect_state.id;
    if (prev === next) return;
    lastState.set(hub.id, next);

    // First sighting — record state but don't notify (avoids spam at extension start)
    if (prev === undefined) return;

    const hubName = hub.identity?.name || hub.hub_url || `hub ${hub.id}`;

    if (next === 'disconnected' || next === 'keyprint_mismatch') {
      await sendNotification(ctx, {
        title: `Hub disconnected: ${hubName}`,
        message: hub.connect_state.str || next,
        priority: 1,
      });
    } else if (next === 'connected' && (prev === 'disconnected' || prev === 'connecting' || prev === 'keyprint_mismatch')) {
      await sendNotification(ctx, {
        title: `Hub reconnected: ${hubName}`,
        message: hub.connect_state.str || 'Connected',
        priority: -1,
      });
    }
  };
};
