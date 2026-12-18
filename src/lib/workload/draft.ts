import { z } from "zod";
import { MODELS, PROVIDERS, TASKS } from "@/lib/catalogue";
import type { Model, TaskId } from "@/lib/catalogue";
import type { Quality, WorkloadLine } from "@/lib/engine/types";

/**
 * The form as the visitor is typing it. Numbers stay as text until the visitor
 * asks for a report, so a half-typed value is never rounded or thrown away.
 */
export interface DraftLine {
  id: string;
  /** The visitor's own name for the line, such as "Support bot". */
  label: string;
  /** Empty until a model is chosen. */
  modelId: string;
  task: TaskId;
  quality: Quality;
  requestsPerMonth: string;
  inputTokens: string;
  outputTokens: string;
  repeatedInputPercent: string;
  deferrablePercent: string;
  cachesToday: boolean;
  batchesToday: boolean;
  /** Fields the intake estimated rather than read from the description. */
  inferred: FieldName[];
}

export interface WorkloadDraft {
  description: string;
  lines: DraftLine[];
}

export const FIELD_NAMES = [
  "modelId",
  "task",
  "quality",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "repeatedInputPercent",
  "deferrablePercent",
  "cachesToday",
  "batchesToday",
] as const;
export type FieldName = (typeof FIELD_NAMES)[number];

export const QUALITIES: readonly { id: Quality; name: string }[] = [
  { id: "must-stay-frontier", name: "Must stay frontier" },
  { id: "good-enough", name: "Good enough is fine" },
  { id: "cheapest", name: "Cheapest that works" },
];

export const MAX_LINES = 10;
export const MAX_LABEL_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 2_000;
export const MAX_REQUESTS_PER_MONTH = 10_000_000_000;
/** Larger than any context window, so the model's own window is the real limit. */
const MAX_TOKENS = 10_000_000;

export type LineErrors = Partial<Record<FieldName, string>>;

export type DraftResult =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; errors: Record<string, LineErrors>; message?: string };

const modelsById = new Map(MODELS.map((model) => [model.id, model]));

function lookUp(modelId: string): Model | undefined {
  return modelsById.get(modelId);
}

export function emptyLine(id: string): DraftLine {
  return {
    id,
    label: "",
    modelId: "",
    task: "chat",
    quality: "good-enough",
    requestsPerMonth: "",
    inputTokens: "",
    outputTokens: "",
    repeatedInputPercent: "0",
    deferrablePercent: "0",
    cachesToday: false,
    batchesToday: false,
    inferred: [],
  };
}

export function emptyDraft(): WorkloadDraft {
  return { description: "", lines: [] };
}

/**
 * Reads an amount the way people type it: "40,000", "40k" or "2.5M".
 * Returns null for anything else, including negatives.
 */
export function parseAmount(text: string): number | null {
  const match = /^(\d+(?:\.\d+)?)([km])?$/i.exec(text.replace(/[\s,_]/g, ""));
  if (!match) return null;
  const scale = { k: 1_000, m: 1_000_000 }[
    (match[2] ?? "").toLowerCase() as "k" | "m"
  ];
  return Math.round(Number(match[1]) * (scale ?? 1) * 1e6) / 1e6;
}

/** Changes fields the visitor edited. An edited value is no longer an estimate. */
export function editLine(
  line: DraftLine,
  changes: Partial<Omit<DraftLine, "id" | "inferred">>,
): DraftLine {
  const changed = Object.keys(changes) as string[];
  return {
    ...line,
    ...changes,
    inferred: line.inferred.filter((field) => !changed.includes(field)),
  };
}

/**
 * Chooses a model. Providers that cache a repeated prefix without being asked
 * are assumed to be caching already, so that saving is not sold back to the visitor.
 */
export function setModel(line: DraftLine, modelId: string): DraftLine {
  const model = lookUp(modelId);
  return editLine(line, {
    modelId,
    cachesToday: model ? PROVIDERS[model.provider].cachesAutomatically : false,
  });
}

function wholeNumber(
  text: string,
  min: number,
  max: number,
  what: string,
): number | string {
  const value = parseAmount(text);
  if (value === null)
    return `Enter ${what} as a number, such as 40,000 or 40k.`;
  if (!Number.isInteger(value)) return `Enter a whole number of ${what}.`;
  if (value < min) return `Enter at least ${min.toLocaleString("en-US")}.`;
  if (value > max) return `Enter at most ${max.toLocaleString("en-US")}.`;
  return value;
}

function percent(text: string): number | string {
  const value = parseAmount(text);
  if (value === null || value > 100) return "Enter a percentage from 0 to 100.";
  return value;
}

function validateLine(
  line: DraftLine,
): { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors } {
  const errors: LineErrors = {};
  const model = lookUp(line.modelId);
  if (!model) errors.modelId = "Choose the model this line runs on.";

  const values = {
    requestsPerMonth: wholeNumber(
      line.requestsPerMonth,
      1,
      MAX_REQUESTS_PER_MONTH,
      "requests",
    ),
    inputTokens: wholeNumber(line.inputTokens, 1, MAX_TOKENS, "tokens"),
    outputTokens: wholeNumber(line.outputTokens, 1, MAX_TOKENS, "tokens"),
    repeatedInputPercent: percent(line.repeatedInputPercent),
    deferrablePercent: percent(line.deferrablePercent),
  };
  for (const [field, value] of Object.entries(values)) {
    if (typeof value === "string") errors[field as FieldName] = value;
  }

  const { inputTokens, outputTokens } = values;
  if (
    model &&
    typeof inputTokens === "number" &&
    typeof outputTokens === "number" &&
    inputTokens + outputTokens > model.contextWindow
  ) {
    errors.inputTokens = `Input and output together exceed ${model.name}'s ${model.contextWindow.toLocaleString("en-US")}-token context window.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const numbers = values as Record<keyof typeof values, number>;
  return {
    ok: true,
    line: {
      modelId: line.modelId,
      task: line.task,
      quality: line.quality,
      requestsPerMonth: numbers.requestsPerMonth,
      inputTokens: numbers.inputTokens,
      outputTokens: numbers.outputTokens,
      repeatedInputShare: numbers.repeatedInputPercent / 100,
      deferrableShare: numbers.deferrablePercent / 100,
      cachesToday: line.cachesToday,
      batchesToday: line.batchesToday,
    },
  };
}

/** Checks the whole draft. Only a draft with no errors reaches the engine. */
export function validateDraft(draft: WorkloadDraft): DraftResult {
  if (draft.lines.length === 0) {
    return {
      ok: false,
      errors: {},
      message: "Add at least one workload line.",
    };
  }
  const lines: WorkloadLine[] = [];
  const errors: Record<string, LineErrors> = {};
  for (const line of draft.lines) {
    const result = validateLine(line);
    if (result.ok) lines.push(result.line);
    else errors[line.id] = result.errors;
  }
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, lines };
}

const taskIds = TASKS.map((task) => task.id) as [TaskId, ...TaskId[]];
const qualityIds = QUALITIES.map((quality) => quality.id) as [
  Quality,
  ...Quality[],
];

/** One line as the browser keeps it. Also checks lines sent to the server. */
export const draftLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(MAX_LABEL_LENGTH),
  modelId: z.string().max(64),
  task: z.enum(taskIds),
  quality: z.enum(qualityIds),
  requestsPerMonth: z.string().max(32),
  inputTokens: z.string().max(32),
  outputTokens: z.string().max(32),
  repeatedInputPercent: z.string().max(32),
  deferrablePercent: z.string().max(32),
  cachesToday: z.boolean(),
  batchesToday: z.boolean(),
  inferred: z.array(z.enum(FIELD_NAMES)),
});

const storedDraft = z.object({
  description: z.string().max(MAX_DESCRIPTION_LENGTH),
  lines: z.array(draftLineSchema),
});

/**
 * Restores a draft saved in the browser. Saved text is untrusted, since it may be
 * from an older version of the site, so anything unreadable starts a fresh draft.
 */
export function restoreDraft(raw: string | null): WorkloadDraft {
  if (!raw) return emptyDraft();
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return emptyDraft();
  }
  const parsed = storedDraft.safeParse(json);
  if (!parsed.success) return emptyDraft();
  return {
    description: parsed.data.description,
    lines: parsed.data.lines
      .slice(0, MAX_LINES)
      .map((line) =>
        modelsById.has(line.modelId) ? line : { ...line, modelId: "" },
      ),
  };
}
