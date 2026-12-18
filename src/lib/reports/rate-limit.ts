const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MAX_TRACKED_ADDRESSES = 50_000;

export interface RateLimit {
  perMinute: number;
  perDay: number;
}

export type RateDecision =
  { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * Counts requests per address over the last minute and the last day, in this
 * process's memory. Exact on one server; each extra instance keeps its own count.
 */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private readonly limit: RateLimit) {}

  check(address: string, now = Date.now()): RateDecision {
    const recent = (this.hits.get(address) ?? []).filter((t) => t > now - DAY);
    const lastMinute = recent.filter((t) => t > now - MINUTE);
    if (lastMinute.length >= this.limit.perMinute) {
      this.remember(address, recent);
      return {
        ok: false,
        retryAfterSeconds: secondsUntil(lastMinute[0] + MINUTE, now),
      };
    }
    if (recent.length >= this.limit.perDay) {
      this.remember(address, recent);
      return {
        ok: false,
        retryAfterSeconds: secondsUntil(recent[0] + DAY, now),
      };
    }
    recent.push(now);
    this.remember(address, recent);
    return { ok: true };
  }

  private remember(address: string, times: number[]) {
    this.hits.delete(address);
    this.hits.set(address, times);
    if (this.hits.size > MAX_TRACKED_ADDRESSES) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
  }
}

function secondsUntil(time: number, now: number): number {
  return Math.max(1, Math.ceil((time - now) / 1000));
}
