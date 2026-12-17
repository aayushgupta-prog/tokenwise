import { z } from "zod";
import { MODELS, PROVIDERS, TASKS } from "@/lib/catalogue";
import type { TaskId } from "@/lib/catalogue";
import type { Quality } from "@/lib/engine/types";
import {
  FIELD_NAMES,
  MAX_LABEL_LENGTH,
  MAX_LINES,
  MAX_REQUESTS_PER_MONTH,
  QUALITIES,
  emptyLine,
  type DraftLine,
} from "@/lib/workload/draft";

const modelIds = MODELS.map((model) => model.id) as [string, ...string[]];
const taskIds = TASKS.map((task) => task.id) as [TaskId, ...TaskId[]];
const qualityIds = QUALITIES.map((quality) => quality.id) as [
  Quality,
  ...Quality[],
];

/**
 * The shape the LLM is asked to return. Structured output enforces this shape,
 * but not ranges, so `readIntakeOutput` checks every value again in code.
 */
export const intakeOutputSchema = z.object({
  lines: z.array(
    z.object({
      label: z.string().describe("A short name for this part of the workload"),
      modelId: z.enum(modelIds),
      task: z.enum(taskIds),
      quality: z.enum(qualityIds),
      requestsPerMonth: z.number(),
      inputTokens: z.number().describe("Average input tokens per request"),
      outputTokens: z.number().describe("Average output tokens per request"),
      repeatedInputPercent: z
        .number()
        .describe("Percent of input that is the same prefix on every request"),
      deferrablePercent: z
        .number()
        .describe("Percent of requests that can wait up to 24 hours"),
      cachesToday: z.boolean(),
      batchesToday: z.boolean(),
      stated: z
        .array(z.enum(FIELD_NAMES))
        .describe(
          "Fields the description states directly. Leave out estimates.",
        ),
    }),
  ),
});

const modelsById = new Map(MODELS.map((model) => [model.id, model]));
const percent = z.number().min(0).max(100);
const tokens = z.number().int().min(1);

const checkedLine = intakeOutputSchema.shape.lines.element
  .extend({
    label: z.string().trim().max(MAX_LABEL_LENGTH),
    requestsPerMonth: z.number().int().min(1).max(MAX_REQUESTS_PER_MONTH),
    inputTokens: tokens,
    outputTokens: tokens,
    repeatedInputPercent: percent,
    deferrablePercent: percent,
  })
  .refine(
    (line) =>
      line.inputTokens + line.outputTokens <=
      (modelsById.get(line.modelId)?.contextWindow ?? 0),
    { message: "Request does not fit the model's context window" },
  );

const checkedOutput = z.object({
  lines: z.array(checkedLine).min(1).max(MAX_LINES),
});

export type IntakeLine = z.infer<typeof checkedLine>;

export type IntakeRead =
  { ok: true; lines: IntakeLine[] } | { ok: false; issue: string };

/** Model output is untrusted input: it is checked like anything a visitor types. */
export function readIntakeOutput(output: unknown): IntakeRead {
  const parsed = checkedOutput.safeParse(output);
  if (parsed.success) return { ok: true, lines: parsed.data.lines };
  const first = parsed.error.issues[0];
  return {
    ok: false,
    issue: `${first.path.join(".") || "output"}: ${first.message}`,
  };
}

/** Turns checked intake lines into form lines, marking every estimate. */
export function linesFromIntake(
  lines: readonly IntakeLine[],
  makeId: () => string,
): DraftLine[] {
  return lines.map((line) => ({
    ...emptyLine(makeId()),
    label: line.label,
    modelId: line.modelId,
    task: line.task,
    quality: line.quality,
    requestsPerMonth: String(line.requestsPerMonth),
    inputTokens: String(line.inputTokens),
    outputTokens: String(line.outputTokens),
    repeatedInputPercent: String(line.repeatedInputPercent),
    deferrablePercent: String(line.deferrablePercent),
    // A guess about caching is worse than the provider's default, which the
    // visitor is told about and can change.
    cachesToday: line.stated.includes("cachesToday")
      ? line.cachesToday
      : automaticCaching(line.modelId),
    batchesToday: line.batchesToday,
    inferred: FIELD_NAMES.filter((field) => !line.stated.includes(field)),
  }));
}

function automaticCaching(modelId: string): boolean {
  const model = modelsById.get(modelId);
  return model ? PROVIDERS[model.provider].cachesAutomatically : false;
}
