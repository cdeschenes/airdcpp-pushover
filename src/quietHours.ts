import type { PushoverPriority } from './transport/Pushover';

const HHMM_RE = /^(\d{1,2}):(\d{2})$/;

const parseHHMM = (s: string): number | null => {
  const m = HHMM_RE.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
};

export const isQuietNow = (start: string, end: string, now = new Date()): boolean => {
  const s = parseHHMM(start);
  const e = parseHHMM(end);
  if (s === null || e === null || s === e) return false;

  const cur = now.getHours() * 60 + now.getMinutes();
  if (s < e) {
    return cur >= s && cur < e;
  }
  // Window crosses midnight (e.g. 22:00 → 07:00)
  return cur >= s || cur < e;
};

export const applyQuietHours = (
  priority: PushoverPriority,
  quietStart: string,
  quietEnd: string,
): PushoverPriority => {
  if (!isQuietNow(quietStart, quietEnd)) return priority;
  // During quiet hours, downgrade everything below "high" to silent.
  // Priority 1+ (high/emergency) still goes through at its original level.
  if (priority >= 1) return priority;
  return -1;
};
