import type { Model, Tier } from "@/lib/catalogue";
import type { Catalogue, WorkloadLine } from "./types";

/** A tiny catalogue with round prices, so expected bills can be worked out by hand. */
function model(
  id: string,
  [input, output, cacheRead, cacheWrite]: [
    number,
    number,
    number | null,
    number | null,
  ],
  overrides: Partial<Model> = {},
): Model {
  const standard = { input, output, cacheRead, cacheWrite };
  return {
    id,
    name: id,
    provider: "openai",
    role: "mid",
    contextWindow: 1_000_000,
    standard,
    batch: {
      input: input / 2,
      output: output / 2,
      cacheRead: cacheRead === null ? null : cacheRead / 2,
      cacheWrite: cacheWrite === null ? null : cacheWrite / 2,
    },
    minCacheTokens: 1_000,
    cacheLifetimeMinutes: 60,
    publishedPrice: "",
    ...overrides,
  };
}

export const BIG = model("big", [10, 50, 1, null]);
export const MEDIUM = model("medium", [4, 20, 0.4, null]);
export const SMALL = model("small", [1, 5, 0.1, null]);

export function catalogue(entries: readonly [Model, Tier | null][]): Catalogue {
  return {
    models: entries.map(([entry]) => entry),
    tierFor: (id) => entries.find(([entry]) => entry.id === id)?.[1] ?? null,
  };
}

export const CATALOGUE = catalogue([
  [BIG, "frontier"],
  [MEDIUM, "strong"],
  [SMALL, "basic"],
]);

/**
 * One million requests of 2,000 tokens in and 200 out. With no cache in use,
 * big costs 2,000 x $10 + 200 x $50 = $30,000 a month.
 */
export const LINE: WorkloadLine = {
  modelId: "big",
  task: "chat",
  quality: "good-enough",
  requestsPerMonth: 1_000_000,
  inputTokens: 2_000,
  outputTokens: 200,
  repeatedInputShare: 0,
  deferrableShare: 0,
  cachesToday: false,
  batchesToday: false,
};
