import type { Model, Rates } from "@/lib/catalogue";
import { MAX_CACHE_HIT_RATE } from "./assumptions";
import type { Practice, WorkloadLine } from "./types";

const TOKENS_PER_PRICE_UNIT = 1_000_000;
const MINUTES_PER_MONTH = 730 * 60;

/**
 * Chance that the previous request was recent enough to keep the prefix cached.
 * Assumes requests arrive at random times at a steady average rate.
 */
export function cacheHitRate(
  requestsPerMonth: number,
  lifetimeMinutes: number,
): number {
  const arrivals = (requestsPerMonth / MINUTES_PER_MONTH) * lifetimeMinutes;
  return Math.min(1 - Math.exp(-arrivals), MAX_CACHE_HIT_RATE);
}

/** Price of a repeated token: some requests hit the cache, the rest write to it. */
function repeatedRate(rates: Rates, hitRate: number): number {
  if (hitRate === 0 || rates.cacheRead === null) return rates.input;
  const missRate = rates.cacheWrite ?? rates.input;
  return hitRate * rates.cacheRead + (1 - hitRate) * missRate;
}

/** What one request costs, before dividing by the 1M-token price unit. */
function requestCost(
  rates: Rates,
  line: WorkloadLine,
  hitRate: number,
): number {
  const repeated = line.inputTokens * line.repeatedInputShare;
  return (
    repeated * repeatedRate(rates, hitRate) +
    (line.inputTokens - repeated) * rates.input +
    line.outputTokens * rates.output
  );
}

/** Monthly bill for a line on a given model, in dollars. */
export function monthlyCost(
  model: Model,
  line: WorkloadLine,
  practice: Practice,
): number {
  const isLong =
    model.longContext !== undefined &&
    line.inputTokens > model.longContext.aboveInputTokens;
  const cards = isLong ? model.longContext! : model;

  const prefix = line.inputTokens * line.repeatedInputShare;
  const hitRate =
    practice.cached && prefix >= model.minCacheTokens
      ? cacheHitRate(line.requestsPerMonth, model.cacheLifetimeMinutes)
      : 0;

  const waiting = practice.batched
    ? line.requestsPerMonth * line.deferrableShare
    : 0;
  const live = line.requestsPerMonth - waiting;

  const liveCost = live * requestCost(cards.standard, line, hitRate);
  const waitingCost =
    waiting * requestCost(cards.batch ?? cards.standard, line, hitRate);
  return (liveCost + waitingCost) / TOKENS_PER_PRICE_UNIT;
}
