import { z } from "zod";
import type { Model } from "@/lib/catalogue";
import {
  extractWorkload,
  type IntakeFailure,
  type ModelCall,
  type TokenUsage,
} from "./extract";
import type { IntakeGuard, Refusal } from "./guard";
import { SYSTEM_PROMPT, userMessage } from "./prompt";
import { intakeOutputSchema, type IntakeLine } from "./validate";

export type IntakeResponse =
  | { ok: true; lines: IntakeLine[] }
  | {
      ok: false;
      reason: IntakeFailure | Refusal | "off" | "region";
      retryAfterSeconds?: number;
    };

const encoder = new TextEncoder();
const schemaBytes = encoder.encode(
  JSON.stringify(z.toJSONSchema(intakeOutputSchema)),
).length;
/** Room for the provider's own wrapping of the prompt and output format. */
const PROVIDER_OVERHEAD_TOKENS = 2_000;

function costUsd(model: Model, usage: TokenUsage): number {
  return (
    (usage.inputTokens * model.standard.input +
      usage.outputTokens * model.standard.output) /
    1_000_000
  );
}

/**
 * The most one call can cost. A token is at least one byte of text, so counting
 * bytes over-counts tokens. Output, thinking included, is capped by max tokens.
 */
export function worstCaseCostUsd(
  model: Model,
  description: string,
  maxOutputTokens: number,
): number {
  const inputTokens =
    encoder.encode(SYSTEM_PROMPT).length +
    encoder.encode(userMessage(description)).length +
    schemaBytes +
    PROVIDER_OVERHEAD_TOKENS;
  return costUsd(model, { inputTokens, outputTokens: maxOutputTokens });
}

interface HandlerOptions {
  guard: IntakeGuard;
  /** Null when the AI is turned off or no key is set. */
  call: ModelCall | null;
  model: Model;
  maxOutputTokens: number;
  timeoutMs: number;
}

/** One intake request, from the visitor's text to lines or a reason to use the form. */
export function createIntakeHandler({
  guard,
  call,
  model,
  maxOutputTokens,
  timeoutMs,
}: HandlerOptions) {
  return async (ip: string, description: string): Promise<IntakeResponse> => {
    if (!call) return { ok: false, reason: "off" };

    const worstCase = worstCaseCostUsd(model, description, maxOutputTokens);
    let admission;
    try {
      admission = await guard.admit(ip, description, worstCase);
    } catch (error) {
      // The limits or the budget could not be checked, so no call is made.
      console.error(`Intake refused, limits unavailable: ${describe(error)}`);
      return { ok: false, reason: "unavailable" };
    }
    if (!admission.ok) {
      const { reason, retryAfterSeconds } = admission;
      return retryAfterSeconds === undefined
        ? { ok: false, reason }
        : { ok: false, reason, retryAfterSeconds };
    }

    const outcome = await extractWorkload(description, call, { timeoutMs });
    // Without a usage report the call may still have been billed, so the
    // reservation stands in full.
    const cost = outcome.usage ? costUsd(model, outcome.usage) : worstCase;
    if (cost > worstCase) {
      // Still recorded in full below: the day's total must match the bill.
      console.error(
        `Intake call cost $${cost.toFixed(4)}, more than its reservation of $${worstCase.toFixed(4)}: worstCaseCostUsd undercounts`,
      );
    }
    try {
      await guard.settle(admission.reservation, cost);
    } catch (error) {
      // The full worst case stays reserved, which overstates the day's spend.
      console.error(`Intake spend not settled: ${describe(error)}`);
    }
    return outcome.ok
      ? { ok: true, lines: outcome.lines }
      : { ok: false, reason: outcome.reason };
  };
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : "unknown error";
}
