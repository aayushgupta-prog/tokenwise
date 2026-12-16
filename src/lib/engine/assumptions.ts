import type { TaskId, Tier } from "@/lib/catalogue";
import type { Quality } from "./types";

/*
 * Every number here is a judgement, not a published fact. ARCHITECTURE.md
 * explains each one, and the results page must show the ones that applied.
 */

export const REQUIRED_TIER: Record<Quality, Tier> = {
  "must-stay-frontier": "frontier",
  "good-enough": "strong",
  cheapest: "basic",
};

/**
 * Share of requests easy enough for a model one tier down. Lower where a wrong
 * answer is costly or errors build up over several steps.
 */
export const EASY_SHARE: Record<TaskId, number> = {
  chat: 0.3,
  classification: 0.5,
  summarisation: 0.4,
  code: 0.2,
  rag: 0.3,
  agentic: 0.1,
};

/** Deploys, prompt edits and evictions miss the cache even on busy traffic. */
export const MAX_CACHE_HIT_RATE = 0.9;

/** A new model means prompt changes and testing, so tiny gains are not worth it. */
export const MIN_SWITCH_GAIN = 0.1;

/** Staying with the current provider wins over a rival this much cheaper or less. */
export const SAME_PROVIDER_MARGIN = 0.05;

/** Meterline's discount, fixed by the brief. */
export const COMMITTED_DISCOUNT = 0.2;

/** Monthly savings, in dollars, that decide what the report says. */
export const HIGH_SAVING = 1_000;
export const LOW_SAVING = 50;
