import {
  HARD_CAP_USD,
  type LimitStore,
  type RateDecision,
  type RateLimit,
} from "./types";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Keys remembered at once, so a flood of new addresses cannot exhaust memory. */
const MAX_TRACKED_KEYS = 50_000;

/**
 * Keeps counts and spend in this process. Exact on one server, and atomic
 * there because no method waits between reading and writing; each extra
 * instance or restart starts from zero, so deployments use Supabase.
 */
export class MemoryLimitStore implements LimitStore {
  private hits = new Map<string, number[]>();
  private spend = new Map<string, number>();

  async take(
    key: string,
    limit: RateLimit,
    now: number,
  ): Promise<RateDecision> {
    const recent = (this.hits.get(key) ?? []).filter((t) => t > now - DAY);
    if (limit.countRefused) recent.push(now);
    // This request, when it is not yet in the list.
    const self = limit.countRefused ? 0 : 1;
    const lastMinute = recent.filter((t) => t > now - MINUTE);

    let decision: RateDecision = { ok: true };
    if (lastMinute.length + self > limit.perMinute) {
      decision = {
        ok: false,
        retryAfterSeconds: secondsUntil(lastMinute[0] + MINUTE, now),
      };
    } else if (recent.length + self > limit.perDay) {
      decision = {
        ok: false,
        retryAfterSeconds: secondsUntil(recent[0] + DAY, now),
      };
    } else if (!limit.countRefused) {
      recent.push(now);
    }
    this.remember(key, recent);
    return decision;
  }

  async reserveSpend(
    day: string,
    amountUsd: number,
    capUsd: number,
  ): Promise<boolean> {
    const cap = Math.min(capUsd, HARD_CAP_USD);
    const spent = this.spend.get(day) ?? 0;
    if (amountUsd < 0 || spent + amountUsd > cap) return false;
    // Only today matters, so earlier days are dropped rather than kept forever.
    this.spend = new Map([[day, spent + amountUsd]]);
    return true;
  }

  async settleSpend(
    day: string,
    reservedUsd: number,
    actualUsd: number,
  ): Promise<void> {
    const spent = this.spend.get(day);
    if (spent === undefined || reservedUsd < 0 || actualUsd < 0) return;
    this.spend.set(day, Math.max(0, spent - reservedUsd + actualUsd));
  }

  async spent(day: string): Promise<number> {
    return this.spend.get(day) ?? 0;
  }

  private remember(key: string, times: number[]) {
    this.hits.delete(key);
    this.hits.set(key, times);
    if (this.hits.size > MAX_TRACKED_KEYS) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
  }
}

function secondsUntil(time: number, now: number): number {
  return Math.max(1, Math.ceil((time - now) / 1000));
}
