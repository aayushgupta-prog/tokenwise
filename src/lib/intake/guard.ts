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
 * Where counts and spend are kept. The memory store suits one server process.
 * A deployment with several instances needs a shared store with the same methods.
 */
export interface GuardStore {
  /** Records a request and returns the times of this address's requests in the last day. */
  recordHit(ip: string, now: number): Promise<number[]>;
  /** Adds the amount to the day's spend only if the total stays within the cap. */
  reserve(day: string, amountUsd: number, capUsd: number): Promise<boolean>;
  /** Replaces a reservation with what the call really cost. */
  settle(day: string, reservedUsd: number, actualUsd: number): Promise<void>;
  spent(day: string): Promise<number>;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Addresses remembered at once, so a flood of new addresses cannot exhaust memory. */
const MAX_TRACKED_ADDRESSES = 50_000;

export class MemoryGuardStore implements GuardStore {
  private hits = new Map<string, number[]>();
  private spend = new Map<string, number>();

  async recordHit(ip: string, now: number): Promise<number[]> {
    const recent = (this.hits.get(ip) ?? []).filter((t) => t > now - DAY);
    recent.push(now);
    this.hits.delete(ip);
    this.hits.set(ip, recent);
    if (this.hits.size > MAX_TRACKED_ADDRESSES) {
      const oldest = this.hits.keys().next().value;
      if (oldest !== undefined) this.hits.delete(oldest);
    }
    return recent;
  }

  async reserve(
    day: string,
    amountUsd: number,
    capUsd: number,
  ): Promise<boolean> {
    const spent = this.spend.get(day) ?? 0;
    if (spent + amountUsd > capUsd) return false;
    // Only today matters, so earlier days are dropped rather than kept forever.
    this.spend = new Map([[day, spent + amountUsd]]);
    return true;
  }

  async settle(
    day: string,
    reservedUsd: number,
    actualUsd: number,
  ): Promise<void> {
    const spent = this.spend.get(day);
    if (spent === undefined) return;
    this.spend.set(day, Math.max(0, spent - reservedUsd + actualUsd));
  }

  async spent(day: string): Promise<number> {
    return this.spend.get(day) ?? 0;
  }
}

function utcDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Decides whether one intake request may call the LLM. Checks run cheapest
 * first, and money is reserved before the call, so requests running at the same
 * time cannot together pass the daily cap.
 */
export class IntakeGuard {
  constructor(
    private readonly limits: GuardLimits,
    private readonly store: GuardStore = new MemoryGuardStore(),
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
    const hits = await this.store.recordHit(ip, now);
    const lastMinute = hits.filter((t) => t > now - MINUTE);
    if (lastMinute.length > this.limits.perIpPerMinute) {
      return {
        ok: false,
        reason: "rate-limited",
        retryAfterSeconds: secondsUntil(lastMinute[0] + MINUTE, now),
      };
    }
    if (hits.length > this.limits.perIpPerDay) {
      return {
        ok: false,
        reason: "rate-limited",
        retryAfterSeconds: secondsUntil(hits[0] + DAY, now),
      };
    }

    const day = utcDay(now);
    const reserved = await this.store.reserve(
      day,
      worstCaseUsd,
      this.limits.dailyBudgetUsd,
    );
    if (!reserved) return { ok: false, reason: "budget-spent" };
    return { ok: true, reservation: { day, amountUsd: worstCaseUsd } };
  }

  async settle(reservation: Reservation, actualUsd: number): Promise<void> {
    await this.store.settle(reservation.day, reservation.amountUsd, actualUsd);
  }

  async spentToday(): Promise<number> {
    return this.store.spent(utcDay(this.now()));
  }
}

function secondsUntil(time: number, now: number): number {
  return Math.max(1, Math.ceil((time - now) / 1000));
}
