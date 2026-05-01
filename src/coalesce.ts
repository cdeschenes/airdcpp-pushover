// Per-source message coalescer.
// When multiple chat messages arrive from the same (sourceKey) within the
// configured window, they are joined into a single Pushover send.

import type { PushoverPriority } from './transport/Pushover';

export interface CoalescedMessage {
  title: string;
  sender: string;
  lines: string[];
  priority: PushoverPriority;
  url?: string;
}

export interface CoalescerEmit {
  (msg: CoalescedMessage): void;
}

interface PendingEntry {
  title: string;
  sender: string;
  lines: string[];
  priority: PushoverPriority;
  url?: string;
  timer: NodeJS.Timeout;
}

export interface Coalescer {
  push(
    sourceKey: string,
    line: string,
    meta: { title: string; sender: string; priority: PushoverPriority; url?: string },
  ): void;
  flushAll(): void;
}

export const createCoalescer = (
  emit: CoalescerEmit,
  getWindowSeconds: () => number,
): Coalescer => {
  const pending = new Map<string, PendingEntry>();

  const flush = (key: string) => {
    const entry = pending.get(key);
    if (!entry) return;
    pending.delete(key);
    clearTimeout(entry.timer);
    emit({
      title: entry.title,
      sender: entry.sender,
      lines: entry.lines,
      priority: entry.priority,
      url: entry.url,
    });
  };

  return {
    push(sourceKey, line, meta) {
      const window = getWindowSeconds();
      if (window <= 0) {
        emit({
          title: meta.title,
          sender: meta.sender,
          lines: [line],
          priority: meta.priority,
          url: meta.url,
        });
        return;
      }

      const existing = pending.get(sourceKey);
      if (existing) {
        existing.lines.push(line);
        // Bump priority upward only (e.g. mention upgrades a routine PM)
        if (meta.priority > existing.priority) existing.priority = meta.priority;
        return;
      }

      const timer = setTimeout(() => flush(sourceKey), window * 1000);
      pending.set(sourceKey, {
        title: meta.title,
        sender: meta.sender,
        lines: [line],
        priority: meta.priority,
        url: meta.url,
        timer,
      });
    },

    flushAll() {
      for (const key of Array.from(pending.keys())) flush(key);
    },
  };
};
