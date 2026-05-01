import { SystemEventMode } from '../settings';
import type { StatusMessage } from '../types';
import { sendNotification, NotifyContext } from '../notify';

export const createSystemEventHandler = (ctx: NotifyContext) => {
  return async (message: StatusMessage) => {
    const mode = ctx.getSetting('system_event_mode') as SystemEventMode;
    if (mode === SystemEventMode.OFF) return;

    const sev = message.severity;
    if (mode === SystemEventMode.ERRORS_ONLY && sev !== 'error') return;
    if (mode === SystemEventMode.WARNINGS && sev !== 'warning' && sev !== 'error') return;

    const priority = sev === 'error' ? 1 : 0;
    const label = message.label ? `[${message.label}] ` : '';

    await sendNotification(ctx, {
      title: `AirDC++ ${sev}`,
      message: `${label}${message.text}`,
      priority,
    });
  };
};
