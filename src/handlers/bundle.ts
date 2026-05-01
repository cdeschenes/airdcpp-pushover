import { BundleMode } from '../settings';
import type { QueueBundle } from '../types';
import { sendNotification, NotifyContext } from '../notify';

const FINISHED_STATES = new Set(['downloaded', 'completed', 'shared']);

// We only want to notify once per bundle per terminal state. The
// queue_bundle_status listener fires for every status transition.
export const createBundleStatusHandler = (ctx: NotifyContext) => {
  const seen = new Map<number, string>();

  return async (bundle: QueueBundle) => {
    const mode = ctx.getSetting('bundle_mode') as BundleMode;
    if (mode === BundleMode.OFF) return;

    const lastSeenState = seen.get(bundle.id);
    if (lastSeenState === bundle.status.id) return;
    seen.set(bundle.id, bundle.status.id);

    const failed = !!bundle.status.failed;
    const finished = FINISHED_STATES.has(bundle.status.id);

    if (mode === BundleMode.FAILED_ONLY && !failed) return;
    if (!failed && !finished) return;

    if (failed) {
      const errMsg =
        bundle.status.hook_error?.str ||
        bundle.status.str ||
        bundle.status.id;
      await sendNotification(ctx, {
        title: `Bundle failed: ${bundle.name}`,
        message: errMsg,
        priority: 1,
      });
    } else if (bundle.status.id === 'shared' || bundle.status.id === 'completed') {
      // Only notify on terminal-success, not the intermediate 'downloaded' tick
      await sendNotification(ctx, {
        title: `Bundle finished: ${bundle.name}`,
        message: bundle.target,
        priority: -1,
      });
    }
  };
};
