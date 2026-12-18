import "server-only";
import { MODELS } from "@/lib/catalogue";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/workload/draft";
import type { ModelCall } from "./extract";
import { limitStore } from "@/lib/limits/server";
import { geminiCall } from "./gemini";
import { IntakeGuard, dailyBudgetUsd } from "./guard";
import { createIntakeHandler } from "./handler";

const DEFAULT_MODEL_ID = "gemini-3.5-flash-lite";
const MAX_OUTPUT_TOKENS = 4_096;
const TIMEOUT_MS = 25_000;

const modelId = process.env.INTAKE_MODEL || DEFAULT_MODEL_ID;
// Only Gemini models can be called here, and the price must be known to cap spend.
const model = MODELS.find(
  (candidate) => candidate.id === modelId && candidate.provider === "google",
);

function configuredCall(): ModelCall | null {
  if (process.env.INTAKE_ENABLED === "false") return null;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!model) {
    console.error(
      `Intake is off: INTAKE_MODEL "${modelId}" is not a Gemini model in the catalogue.`,
    );
    return null;
  }
  return geminiCall({
    apiKey,
    modelId: model.id,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  });
}

/**
 * Counts and spend live in the shared limit store: Supabase when it is set up,
 * so every server instance draws on one budget that survives restarts, and
 * this process's memory otherwise. The database also refuses any day over
 * $5, whatever budget is configured here.
 */
const guard = new IntakeGuard(
  {
    maxDescriptionLength: MAX_DESCRIPTION_LENGTH,
    perIpPerMinute: 3,
    perIpPerDay: 20,
    dailyBudgetUsd: dailyBudgetUsd(process.env.INTAKE_DAILY_BUDGET_USD),
  },
  limitStore,
);

export const handleIntake = createIntakeHandler({
  guard,
  call: configuredCall(),
  // When no Gemini model is configured the call is null and this is never used.
  model: model ?? MODELS[0],
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  timeoutMs: TIMEOUT_MS,
});
