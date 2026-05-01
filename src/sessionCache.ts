// Lightweight async cache with TTL — used to avoid one HTTP call per chat
// message when looking up the hub/PM session metadata for a notification.

const DEFAULT_TTL_MS = 5 * 60 * 1000;

export interface AsyncTTLCache<T> {
  get(key: string | number): Promise<T>;
  invalidate(key: string | number): void;
  clear(): void;
}

export const createSessionCache = <T,>(
  fetcher: (key: string | number) => Promise<T>,
  ttl = DEFAULT_TTL_MS,
): AsyncTTLCache<T> => {
  const store = new Map<string | number, { value: T; expires: number }>();

  return {
    async get(key) {
      const now = Date.now();
      const cached = store.get(key);
      if (cached && cached.expires > now) return cached.value;

      const value = await fetcher(key);
      store.set(key, { value, expires: now + ttl });
      return value;
    },
    invalidate(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
};
