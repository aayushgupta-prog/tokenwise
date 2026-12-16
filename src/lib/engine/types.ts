import type { Model, TaskId, Tier } from "@/lib/catalogue";

export type Quality = "must-stay-frontier" | "good-enough" | "cheapest";

export interface WorkloadLine {
  modelId: string;
  task: TaskId;
  quality: Quality;
  requestsPerMonth: number;
  /** Average tokens per request. */
  inputTokens: number;
  outputTokens: number;
  /** Share of the input that is the same prefix on every request, 0 to 1. */
  repeatedInputShare: number;
  /** Share of requests that can wait up to 24 hours, 0 to 1. */
  deferrableShare: number;
  /** Discounts already in the user's bill, so they are not sold back to them. */
  cachesToday: boolean;
  batchesToday: boolean;
}

/** Which discounts a bill is calculated with. */
export interface Practice {
  cached: boolean;
  batched: boolean;
}

/** Levers that make up the headline saving, in the order they are applied. */
export const LEVERS = ["downgrade", "routing", "caching", "batch"] as const;
export type Lever = (typeof LEVERS)[number];

export interface LeverStep {
  lever: Lever;
  /** Dollars a month. Zero when the lever does not help. */
  saving: number;
}

export interface ModelOption {
  modelId: string;
  tier: Tier;
  /** Monthly bill on this model with every worthwhile discount applied. */
  monthlyCost: number;
}

export interface LineResult {
  currentCost: number;
  optimisedCost: number;
  recommendedModelId: string;
  /** Small model that takes the easy requests, when routing is recommended. */
  routedModelId: string | null;
  steps: LeverStep[];
  /** Up to three models that meet the requirement, cheapest first. */
  options: ModelOption[];
  /** Extra saving from Meterline's contract. Never part of optimisedCost. */
  committedSaving: number;
  /** Routing a "must stay frontier" user could choose. Never counted. */
  optionalRouting: { modelId: string; saving: number } | null;
}

export type SavingBand = "high" | "moderate" | "low";

export interface WorkloadReport {
  lines: LineResult[];
  currentCost: number;
  optimisedCost: number;
  monthlySaving: number;
  annualSaving: number;
  committedSaving: number;
  savingByLever: Record<Lever, number>;
  band: SavingBand;
}

/** Where the engine gets models and tiers from. Tests pass a small one. */
export interface Catalogue {
  models: readonly Model[];
  tierFor: (modelId: string, task: TaskId) => Tier | null;
}
