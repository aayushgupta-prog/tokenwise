import { confirmStated } from "./stated";
import { readIntakeOutput, type IntakeLine } from "./validate";

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

/** One call to the LLM. It must stop when the signal aborts. */
export type ModelCall = (
  description: string,
  signal: AbortSignal,
) => Promise<{ output: unknown; usage: TokenUsage }>;

/**
 * Why the intake could not fill the form. Every reason sends the visitor to the
 * manual form; they differ only in the message shown.
 */
export type IntakeFailure =
  "timeout" | "unavailable" | "invalid" | "no-workload";

export type IntakeOutcome =
  | { ok: true; lines: IntakeLine[]; usage: TokenUsage }
  | { ok: false; reason: IntakeFailure; usage: TokenUsage | null };

const TIMED_OUT = Symbol("timed out");

/**
 * Asks the LLM once, with a hard timeout and no retries, and checks what comes back.
 * Never throws: every failure becomes an outcome the page can explain.
 */
export async function extractWorkload(
  description: string,
  call: ModelCall,
  { timeoutMs }: { timeoutMs: number },
): Promise<IntakeOutcome> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(TIMED_OUT);
    }, timeoutMs);
  });

  try {
    const reply = await Promise.race([
      call(description, controller.signal),
      deadline,
    ]);
    if (reply === TIMED_OUT)
      return { ok: false, reason: "timeout", usage: null };

    const read = readIntakeOutput(reply.output);
    if (read.ok) {
      const lines = confirmStated(read.lines, description);
      return { ok: true, lines, usage: reply.usage };
    }
    return {
      ok: false,
      reason: noLines(reply.output) ? "no-workload" : "invalid",
      usage: reply.usage,
    };
  } catch {
    if (controller.signal.aborted)
      return { ok: false, reason: "timeout", usage: null };
    return { ok: false, reason: "unavailable", usage: null };
  } finally {
    clearTimeout(timer);
  }
}

function noLines(output: unknown): boolean {
  return (
    typeof output === "object" &&
    output !== null &&
    Array.isArray((output as { lines?: unknown }).lines) &&
    (output as { lines: unknown[] }).lines.length === 0
  );
}
