import type { Model, Provider, ProviderId, Rates } from "./types";

/**
 * Every figure here was read from the provider's own page on the date in
 * PRICING_SOURCES.md. A test fails if the two files disagree.
 */
export const PRICES_CHECKED_ON = "2026-12-16";

export const PROVIDERS: Record<ProviderId, Provider> = {
  openai: {
    name: "OpenAI",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    cachesAutomatically: true,
  },
  anthropic: {
    name: "Anthropic",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    cachesAutomatically: false,
  },
  google: {
    name: "Google",
    pricingUrl: "https://aistudio.google.com/docs/pricing",
    cachesAutomatically: true,
  },
  mistral: {
    name: "Mistral",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    cachesAutomatically: false,
  },
  deepseek: {
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    cachesAutomatically: true,
  },
  groq: {
    name: "Groq",
    pricingUrl: "https://console.groq.com/docs/models",
    cachesAutomatically: true,
  },
  together: {
    name: "Together AI",
    pricingUrl: "https://docs.together.ai/docs/serverless/models",
    cachesAutomatically: true,
  },
};

function rates(
  input: number,
  output: number,
  cacheRead: number | null,
  cacheWrite: number | null = null,
): Rates {
  return { input, output, cacheRead, cacheWrite };
}

function scale(card: Rates, factor: number): Rates {
  return {
    input: card.input * factor,
    output: card.output * factor,
    cacheRead: card.cacheRead === null ? null : card.cacheRead * factor,
    cacheWrite: card.cacheWrite === null ? null : card.cacheWrite * factor,
  };
}

/** For providers whose 50% batch discount also applies to cached tokens. */
const half = (card: Rates) => scale(card, 0.5);

/** For providers whose batch rate replaces the cache discount. */
const halfWithoutCache = (card: Rates): Rates => ({
  ...half(card),
  cacheRead: null,
  cacheWrite: null,
});

function describe(card: Rates): string {
  return `input $${card.input} / output $${card.output} per 1M tokens`;
}

type ModelSpec = Omit<Model, "provider" | "publishedPrice" | "batch">;

/* OpenAI. Above 272K input tokens, input and cache rates double and output is 1.5x. */

function openai(
  spec: Omit<ModelSpec, "minCacheTokens" | "cacheLifetimeMinutes">,
): Model {
  return {
    ...spec,
    provider: "openai",
    batch: half(spec.standard),
    minCacheTokens: 1_024,
    cacheLifetimeMinutes: 30,
    publishedPrice: describe(spec.standard),
  };
}

function openaiLongContext(short: Rates): Model["longContext"] {
  const standard = { ...scale(short, 2), output: short.output * 1.5 };
  return { aboveInputTokens: 272_000, standard, batch: half(standard) };
}

const ASTRA = rates(8, 40, 0.4, 10);
const SOL = rates(2, 10, 0.1, 2.5);
const TERRA = rates(1, 5, 0.05, 1.25);
const LUNA = rates(0.1, 0.5, 0.01, 0.125);
const GPT_5_5 = rates(5, 30, 0.5);

/** Models before GPT-5.6 keep cache entries for 5 to 10 idle minutes. */
const OLD_OPENAI_CACHE = { cacheLifetimeMinutes: 5 };

const OPENAI: Model[] = [
  openai({
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    role: "flagship",
    contextWindow: 1_050_000,
    standard: ASTRA,
    longContext: openaiLongContext(ASTRA),
  }),
  openai({
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    role: "mid",
    contextWindow: 1_050_000,
    standard: SOL,
    longContext: openaiLongContext(SOL),
  }),
  openai({
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    role: "mid",
    contextWindow: 1_050_000,
    standard: TERRA,
    longContext: openaiLongContext(TERRA),
  }),
  openai({
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    role: "small",
    contextWindow: 1_050_000,
    standard: LUNA,
    longContext: openaiLongContext(LUNA),
  }),
  openai({
    id: "gpt-5.5",
    name: "GPT-5.5",
    role: "legacy",
    contextWindow: 1_050_000,
    standard: GPT_5_5,
    longContext: openaiLongContext(GPT_5_5),
  }),
  {
    ...openai({
      id: "gpt-5.4-mini",
      name: "GPT-5.4 mini",
      role: "legacy",
      contextWindow: 400_000,
      standard: rates(0.75, 4.5, 0.075),
    }),
    ...OLD_OPENAI_CACHE,
  },
  // OpenAI lists no cached batch rate for the GPT-4 family.
  {
    ...openai({
      id: "gpt-4.1",
      name: "GPT-4.1",
      role: "legacy",
      contextWindow: 1_047_576,
      standard: rates(2, 8, 0.5),
    }),
    ...OLD_OPENAI_CACHE,
    batch: rates(1, 4, null),
  },
  {
    ...openai({
      id: "gpt-4o",
      name: "GPT-4o",
      role: "legacy",
      contextWindow: 128_000,
      standard: rates(2.5, 10, 1.25),
    }),
    ...OLD_OPENAI_CACHE,
    batch: rates(1.25, 5, null),
  },
  {
    ...openai({
      id: "gpt-4o-mini",
      name: "GPT-4o mini",
      role: "legacy",
      contextWindow: 128_000,
      standard: rates(0.15, 0.6, 0.075),
    }),
    ...OLD_OPENAI_CACHE,
    batch: rates(0.075, 0.3, null),
  },
];

/* Anthropic. Cache and batch discounts multiply, per its pricing page. */

function anthropic(spec: Omit<ModelSpec, "cacheLifetimeMinutes">): Model {
  return {
    ...spec,
    provider: "anthropic",
    batch: half(spec.standard),
    cacheLifetimeMinutes: 5,
    publishedPrice: describe(spec.standard),
  };
}

const HAIKU_LONG = rates(0.5, 2.5, 0.05, 0.625);

const ANTHROPIC: Model[] = [
  anthropic({
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    role: "flagship",
    contextWindow: 1_000_000,
    minCacheTokens: 512,
    standard: rates(8, 40, 0.2, 10),
  }),
  anthropic({
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    role: "flagship",
    contextWindow: 1_000_000,
    minCacheTokens: 512,
    standard: rates(4, 20, 0.2, 5),
  }),
  anthropic({
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    role: "mid",
    contextWindow: 1_000_000,
    minCacheTokens: 512,
    standard: rates(2, 10, 0.1, 2.5),
  }),
  anthropic({
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    role: "small",
    contextWindow: 1_000_000,
    minCacheTokens: 512,
    standard: rates(0.1, 0.5, 0.01, 0.125),
    longContext: {
      aboveInputTokens: 100_000,
      standard: HAIKU_LONG,
      batch: half(HAIKU_LONG),
    },
  }),
  anthropic({
    id: "claude-opus-4-6",
    name: "Claude Opus 4.6",
    role: "legacy",
    contextWindow: 1_000_000,
    minCacheTokens: 4_096,
    standard: rates(5, 25, 0.5, 6.25),
  }),
  anthropic({
    id: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    role: "legacy",
    contextWindow: 1_000_000,
    minCacheTokens: 1_024,
    standard: rates(3, 15, 0.3, 3.75),
  }),
  anthropic({
    id: "claude-haiku-4-5",
    name: "Claude Haiku 4.5",
    role: "legacy",
    contextWindow: 200_000,
    minCacheTokens: 4_096,
    standard: rates(1, 5, 0.1, 1.25),
  }),
];

/* Google. Implicit caching has no promised lifetime, so we assume a short one. */

function google(
  spec: Omit<
    ModelSpec,
    "contextWindow" | "minCacheTokens" | "cacheLifetimeMinutes"
  >,
): Model {
  return {
    ...spec,
    provider: "google",
    contextWindow: 1_000_000,
    batch: half(spec.standard),
    minCacheTokens: 4_096,
    cacheLifetimeMinutes: 5,
    publishedPrice: describe(spec.standard),
  };
}

const GOOGLE: Model[] = [
  google({
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    role: "flagship",
    standard: rates(4, 20, 0.2),
  }),
  google({
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    role: "mid",
    standard: rates(3, 15, 0.15),
  }),
  google({
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    role: "mid",
    standard: rates(1.5, 7.5, 0.075),
  }),
  google({
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    role: "small",
    standard: rates(0.3, 2.5, 0.03),
  }),
  {
    ...google({
      id: "gemini-3.1-pro-preview",
      name: "Gemini 3.1 Pro Preview",
      role: "legacy",
      standard: rates(2, 12, 0.2),
    }),
    // Batch cache hits are billed at the standard cached rate on this model.
    batch: rates(1, 6, 0.2),
    longContext: {
      aboveInputTokens: 200_000,
      standard: rates(4, 18, 0.4),
      batch: rates(2, 9, 0.4),
    },
  },
  google({
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash-Lite",
    role: "legacy",
    standard: rates(0.25, 1.5, 0.025),
  }),
];

/* Mistral. No cached batch rate is documented, so none is assumed. */

function mistral(
  spec: Omit<ModelSpec, "minCacheTokens" | "cacheLifetimeMinutes">,
): Model {
  return {
    ...spec,
    provider: "mistral",
    batch: halfWithoutCache(spec.standard),
    minCacheTokens: 64,
    cacheLifetimeMinutes: 5,
    publishedPrice: describe(spec.standard),
  };
}

const MISTRAL: Model[] = [
  mistral({
    id: "mistral-large-4",
    name: "Mistral Large 4",
    role: "flagship",
    contextWindow: 1_000_000,
    standard: rates(0.7, 2.1, 0.07),
  }),
  mistral({
    id: "mistral-small-4",
    name: "Mistral Small 4",
    role: "mid",
    contextWindow: 256_000,
    standard: rates(0.15, 0.6, null),
  }),
  mistral({
    id: "ministral-3-3b",
    name: "Ministral 3 (3B)",
    role: "small",
    contextWindow: 256_000,
    standard: rates(0.1, 0.1, null),
  }),
];

/*
 * DeepSeek charges double at peak: 01:00-04:00 and 06:00-10:00 UTC, Monday to
 * Friday. Traffic spread evenly over the week meets peak prices 35 hours in 168.
 * There is no batch API, but work that can wait can run entirely off-peak.
 */
const DEEPSEEK_PEAK_SHARE = 35 / 168;

function deepseek(
  spec: Omit<
    ModelSpec,
    "contextWindow" | "minCacheTokens" | "cacheLifetimeMinutes" | "standard"
  > & { offPeak: Rates },
): Model {
  const { offPeak, ...rest } = spec;
  const peak = scale(offPeak, 2);
  return {
    ...rest,
    provider: "deepseek",
    contextWindow: 1_000_000,
    standard: scale(offPeak, 1 + DEEPSEEK_PEAK_SHARE),
    batch: offPeak,
    // Not documented, so the strictest minimum among the other providers.
    minCacheTokens: 4_096,
    cacheLifetimeMinutes: 60,
    publishedPrice: `off-peak ${describe(offPeak)}, peak ${describe(peak)}`,
  };
}

const DEEPSEEK: Model[] = [
  deepseek({
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    role: "flagship",
    offPeak: rates(0.66, 1.98, 0.022),
  }),
  deepseek({
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    role: "small",
    offPeak: rates(0.15, 0.6, 0.003),
  }),
];

/* Groq. Cached input is half price, and that does not stack with batch. */

function groq(id: string, name: string, role: Model["role"], card: Rates) {
  return {
    id,
    name,
    role,
    provider: "groq",
    contextWindow: 131_072,
    standard: card,
    batch: halfWithoutCache(card),
    // Documented as 128 to 1,024 depending on the model.
    minCacheTokens: 1_024,
    cacheLifetimeMinutes: 120,
    publishedPrice: describe(card),
  } satisfies Model;
}

const GROQ: Model[] = [
  groq(
    "groq/gpt-oss-120b",
    "gpt-oss-120b",
    "flagship",
    rates(0.33, 0.71, 0.165),
  ),
  groq("groq/gpt-oss-20b", "gpt-oss-20b", "small", rates(0.17, 0.36, 0.085)),
];

/* Together AI. Its batch API runs chat models at standard rates. */

function together(id: string, name: string, role: Model["role"], card: Rates) {
  return {
    id,
    name,
    role,
    provider: "together",
    contextWindow: 1_048_575,
    standard: card,
    batch: null,
    // Together says the minimum varies by model and can change.
    minCacheTokens: 4_096,
    cacheLifetimeMinutes: 60,
    publishedPrice: describe(card),
  } satisfies Model;
}

const TOGETHER: Model[] = [
  together(
    "together/kimi-k3.1-pro",
    "Kimi K3.1 Pro",
    "flagship",
    rates(2, 10, 0.2),
  ),
  together("together/glm-5.3", "GLM-5.3", "mid", rates(1.26, 3.96, 0.234)),
  together(
    "together/glm-5.3-flash",
    "GLM-5.3 Flash",
    "small",
    rates(0.15, 0.5, 0.03),
  ),
];

export const MODELS: readonly Model[] = [
  ...OPENAI,
  ...ANTHROPIC,
  ...GOOGLE,
  ...MISTRAL,
  ...DEEPSEEK,
  ...GROQ,
  ...TOGETHER,
];

export function findModel(
  id: string,
  models: readonly Model[] = MODELS,
): Model {
  const model = models.find((candidate) => candidate.id === id);
  if (!model) throw new RangeError(`Unknown model "${id}"`);
  return model;
}
