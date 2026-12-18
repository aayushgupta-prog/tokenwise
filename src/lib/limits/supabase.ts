import { z } from "zod";
import type { LimitStore, RateDecision, RateLimit } from "./types";

const takeRows = z
  .array(z.object({ allowed: z.boolean(), retry_after_seconds: z.number() }))
  .length(1);
const spendRows = z.array(
  z.object({ spent_usd: z.union([z.number(), z.string()]) }),
);

/**
 * Calls the functions in supabase/migrations/20261219000000_durable_limits.sql
 * with the server's secret key. Each is one transaction in the database, so
 * every server instance shares the same counts and none can race another.
 * Any failure throws: callers refuse the request rather than let it through.
 */
export class SupabaseLimitStore implements LimitStore {
  constructor(
    private readonly url: string,
    private readonly secretKey: string,
  ) {}

  private headers(): HeadersInit {
    return {
      apikey: this.secretKey,
      // Legacy service-role keys are JWTs and also need the bearer header.
      ...(this.secretKey.startsWith("eyJ")
        ? { Authorization: `Bearer ${this.secretKey}` }
        : {}),
      "Content-Type": "application/json",
    };
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(
      `${this.url.replace(/\/+$/, "")}/rest/v1/${path}`,
      {
        ...init,
        headers: this.headers(),
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      },
    );
    if (!response.ok) {
      throw new Error(
        `Supabase answered ${response.status} for ${path.split("?")[0]}`,
      );
    }
    return response;
  }

  private rpc(name: string, args: Record<string, unknown>): Promise<Response> {
    return this.request(`rpc/${name}`, {
      method: "POST",
      body: JSON.stringify(args),
    });
  }

  // The database's own clock decides the windows, the same for every instance.
  async take(key: string, limit: RateLimit): Promise<RateDecision> {
    const response = await this.rpc("take_rate_limit", {
      p_key: key,
      p_per_minute: limit.perMinute,
      p_per_day: limit.perDay,
      p_count_refused: limit.countRefused ?? false,
    });
    const [row] = takeRows.parse(await response.json());
    return row.allowed
      ? { ok: true }
      : { ok: false, retryAfterSeconds: row.retry_after_seconds };
  }

  async reserveSpend(
    day: string,
    amountUsd: number,
    capUsd: number,
  ): Promise<boolean> {
    const response = await this.rpc("reserve_llm_spend", {
      p_day: day,
      p_amount: amountUsd,
      p_cap: capUsd,
    });
    return z.boolean().parse(await response.json());
  }

  async settleSpend(
    day: string,
    reservedUsd: number,
    actualUsd: number,
  ): Promise<void> {
    await this.rpc("settle_llm_spend", {
      p_day: day,
      p_reserved: reservedUsd,
      p_actual: actualUsd,
    });
  }

  async spent(day: string): Promise<number> {
    const response = await this.request(
      `llm_spend?day=eq.${encodeURIComponent(day)}&select=spent_usd`,
      { method: "GET" },
    );
    const [row] = spendRows.parse(await response.json());
    return row ? Number(row.spent_usd) : 0;
  }
}
