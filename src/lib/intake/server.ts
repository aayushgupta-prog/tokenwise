import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODELS } from "@/lib/catalogue";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/workload/draft";
import type { ModelCall } from "./extract";
import { limitStore } from "@/lib/limits/server";
import { HARD_CAP_USD } from "@/lib/limits/types";
import { IntakeGuard } from "./guard";
import { createIntakeHandler } from "./handler";
import { SYSTEM_PROMPT, userMessage } from "./prompt";
import { intakeOutputSchema } from "./validate";

const DEFAULT_BUDGET_USD = 4.5;
const DEFAULT_MODEL_ID = "claude-opus-5-5";
const MAX_OUTPUT_TOKENS = 4_096;
const TIMEOUT_MS = 25_000;

function budget(): number {
  const value = Number(process.env.INTAKE_DAILY_BUDGET_USD);
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_BUDGET_USD;
  return Math.min(value, HARD_CAP_USD);
}

const modelId = process.env.INTAKE_MODEL || DEFAULT_MODEL_ID;
// Only Anthropic models can be called here, and the price must be known to cap spend.
const model = MODELS.find(
  (candidate) => candidate.id === modelId && candidate.provider === "anthropic",
);

function anthropicCall(client: Anthropic, id: string): ModelCall {
  return async (description, signal) => {
    const response = await client.messages.create(
      {
        model: id,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage(description) }],
        output_config: {
          effort: "low",
          format: zodOutputFormat(intakeOutputSchema),
        },
      },
      // One attempt only: a retry would double the cost and the wait.
      { signal, maxRetries: 0, timeout: TIMEOUT_MS },
    );
    const usage = {
      inputTokens:
        response.usage.input_tokens +
        (response.usage.cache_creation_input_tokens ?? 0) +
        (response.usage.cache_read_input_tokens ?? 0),
      outputTokens: response.usage.output_tokens,
    };
    // A refusal or a reply cut off at max_tokens is not usable output.
    if (response.stop_reason !== "end_turn") return { output: null, usage };
    const text = response.content.find((block) => block.type === "text")?.text;
    try {
      return { output: text === undefined ? null : JSON.parse(text), usage };
    } catch {
      return { output: null, usage };
    }
  };
}

function configuredCall(): ModelCall | null {
  if (process.env.INTAKE_ENABLED === "false") return null;
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!model) {
    console.error(
      `Intake is off: INTAKE_MODEL "${modelId}" is not an Anthropic model in the catalogue.`,
    );
    return null;
  }
  return anthropicCall(new Anthropic(), model.id);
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
    dailyBudgetUsd: budget(),
  },
  limitStore,
);

export const handleIntake = createIntakeHandler({
  guard,
  call: configuredCall(),
  // When no Anthropic model is configured the call is null and this is never used.
  model: model ?? MODELS[0],
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  timeoutMs: TIMEOUT_MS,
});
