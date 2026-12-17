export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

export interface Provider {
  name: string;
  pricingUrl: string;
  /** True when a repeated prefix is cached without any change to the request. */
  cachesAutomatically: boolean;
}

/** US dollars per 1M tokens. */
export interface Rates {
  input: number;
  output: number;
  /** Null when the provider publishes no cached rate, so repeats cost full price. */
  cacheRead: number | null;
  /** Null when writing to the cache costs the same as ordinary input. */
  cacheWrite: number | null;
}

export interface RateCards {
  standard: Rates;
  /** Null when the provider gives no discount for work that can wait. */
  batch: Rates | null;
}

/** Legacy models can be a starting point, but are never recommended. */
export type ModelRole = "flagship" | "mid" | "small" | "legacy";

export interface Model extends RateCards {
  id: string;
  name: string;
  provider: ProviderId;
  role: ModelRole;
  contextWindow: number;
  /** Rates for the whole request once its input passes a threshold. */
  longContext?: RateCards & { aboveInputTokens: number };
  /** Shortest repeated prefix the provider will cache. */
  minCacheTokens: number;
  /** How long an unused cache entry survives. */
  cacheLifetimeMinutes: number;
  /** The price as the provider words it, repeated in PRICING_SOURCES.md. */
  publishedPrice: string;
}
