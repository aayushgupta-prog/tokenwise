export interface RateLimit {
  perMinute: number;
  perDay: number;
  /** Count refused requests too, so a client that keeps retrying stays refused. */
  countRefused?: boolean;
}

export type RateDecision =
  { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * Where rate-limit counts and the day's LLM spend are kept. Supabase shares
 * them across server instances and restarts; memory serves one process, for
 * local runs and tests. Every method is one atomic step in its store.
 */
export interface LimitStore {
  /** Decides one request for this key over sliding one-minute and one-day windows. */
  take(key: string, limit: RateLimit, now: number): Promise<RateDecision>;
  /** Adds the amount to the day's spend only if the total stays within the cap. */
  reserveSpend(
    day: string,
    amountUsd: number,
    capUsd: number,
  ): Promise<boolean>;
  /** Replaces a reservation with what the call really cost. */
  settleSpend(
    day: string,
    reservedUsd: number,
    actualUsd: number,
  ): Promise<void>;
  spent(day: string): Promise<number>;
}

/** The most the LLM key may spend in a day, whatever is configured. */
export const HARD_CAP_USD = 5;
