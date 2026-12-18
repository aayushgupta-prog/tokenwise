import { MemoryLimitStore } from "@/lib/limits/memory";
import { limitKey } from "@/lib/limits/rate-limiter";
import type { LimitStore } from "@/lib/limits/types";

export interface GuardLimits {
  maxDescriptionLength: number;
  perIpPerMinute: number;
  perIpPerDay: number;
  /** Most the LLM key may spend in one UTC day, in dollars. */
  dailyBudgetUsd: number;
}

export interface Reservation {
  day: string;
  amountUsd: number;
}

export type Refusal = "empty" | "too-long" | "rate-limited" | "budget-spent";

export type Admission =
  | { ok: true; reservation: Reservation }
  | { ok: false; reason: Refusal; retryAfterSeconds?: number };

/**
 * The most the server will budget in a day. It sits below the database's $5
 * ceiling on purpose: settling records what a call really cost, so if calls in
 * flight ever cost more than they reserved, the difference lands in this gap.
 */
const MAX_DAILY_BUDGET_USD = 4.5;

/** Reads INTAKE_DAILY_BUDGET_USD, which can lower the budget but not raise it. */
export function dailyBudgetUsd(setting: string | undefined): number {
  const value = Number(setting);
  if (!Number.isFinite(value) || value <= 0) return MAX_DAILY_BUDGET_USD;
  return Math.min(value, MAX_DAILY_BUDGET_USD);
}

function utcDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Decides whether one intake request may call the LLM. Checks run cheapest
 * first, and money is reserved before the call, so requests running at the same
 * time cannot together pass the daily cap. With the Supabase store the counts
 * and the cap are shared by every server instance and survive restarts. If the
 * store cannot be reached, `admit` throws and no call is made.
 */
export class IntakeGuard {
  constructor(
    private readonly limits: GuardLimits,
    private readonly store: LimitStore = new MemoryLimitStore(),
    private readonly now: () => number = Date.now,
  ) {}

  async admit(
    ip: string,
    description: string,
    worstCaseUsd: number,
  ): Promise<Admission> {
    if (description.trim() === "") return { ok: false, reason: "empty" };
    if (description.length > this.limits.maxDescriptionLength) {
      return { ok: false, reason: "too-long" };
    }

    const now = this.now();
    // Refused requests count too, so a client that keeps retrying stays refused.
    const allowed = await this.store.take(
      limitKey("intake", ip),
      {
        perMinute: this.limits.perIpPerMinute,
        perDay: this.limits.perIpPerDay,
        countRefused: true,
      },
      now,
    );
    if (!allowed.ok) {
      return {
        ok: false,
        reason: "rate-limited",
        retryAfterSeconds: allowed.retryAfterSeconds,
      };
    }

    const day = utcDay(now);
    const reserved = await this.store.reserveSpend(
      day,
      worstCaseUsd,
      this.limits.dailyBudgetUsd,
    );
    if (!reserved) return { ok: false, reason: "budget-spent" };
    return { ok: true, reservation: { day, amountUsd: worstCaseUsd } };
  }

  async settle(reservation: Reservation, actualUsd: number): Promise<void> {
    await this.store.settleSpend(
      reservation.day,
      reservation.amountUsd,
      actualUsd,
    );
  }

  async spentToday(): Promise<number> {
    return this.store.spent(utcDay(this.now()));
  }
}
