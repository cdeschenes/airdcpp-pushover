// Simple token-bucket rate limiter.
// Default: 30 tokens, refills at 0.5/sec (~30/minute, with burst headroom).
// We don't queue — if the bucket is empty, send() returns false and the caller drops the message.

export interface TokenBucket {
  take(): boolean;
  state(): { tokens: number; capacity: number };
}

export const createTokenBucket = (
  capacity = 30,
  refillPerSecond = 0.5,
): TokenBucket => {
  let tokens = capacity;
  let last = Date.now();

  const refill = () => {
    const now = Date.now();
    const elapsed = (now - last) / 1000;
    if (elapsed > 0) {
      tokens = Math.min(capacity, tokens + elapsed * refillPerSecond);
      last = now;
    }
  };

  return {
    take() {
      refill();
      if (tokens >= 1) {
        tokens -= 1;
        return true;
      }
      return false;
    },
    state() {
      refill();
      return { tokens, capacity };
    },
  };
};
