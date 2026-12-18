import type { IntakeResponse } from "@/lib/intake/handler";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/workload/draft";
import { formatFull } from "@/lib/format/number";

type Reason = Exclude<IntakeResponse, { ok: true }>["reason"];

const FORM = "Fill in the form below instead. It gives the same report.";

/** What to tell the visitor when the intake cannot fill the form, and what to do next. */
export function intakeMessage(
  reason: Reason,
  retryAfterSeconds?: number,
): string {
  switch (reason) {
    case "off":
      return `The AI helper is turned off right now. ${FORM}`;
    case "region":
      return `The AI helper is not available in your country yet. ${FORM}`;
    case "timeout":
      return `The AI helper took too long, so nothing was filled in. ${FORM}`;
    case "unavailable":
      return `The AI helper could not be reached. ${FORM}`;
    case "invalid":
      return `The AI helper's answer failed our checks, so none of it was used. ${FORM}`;
    case "no-workload":
      return "We could not find an LLM workload in that description. Name the model, the task and roughly how many requests, or fill in the form below.";
    case "rate-limited":
      return `You have used the AI helper a lot in a short time. Try again ${waitPhrase(retryAfterSeconds)}, or fill in the form below.`;
    case "budget-spent":
      return `The AI helper has used today's budget. It resets at midnight UTC. ${FORM}`;
    case "too-long":
      return `Keep the description under ${formatFull(MAX_DESCRIPTION_LENGTH)} characters.`;
    case "empty":
      return "Write a description first, or fill in the form below.";
  }
}

function waitPhrase(seconds?: number): string {
  if (!seconds) return "later";
  if (seconds < 90) return `in ${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 90) return `in ${minutes} minutes`;
  return `in ${Math.ceil(minutes / 60)} hours`;
}
