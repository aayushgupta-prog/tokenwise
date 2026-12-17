"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { optimiseWorkload } from "@/lib/engine/optimise";
import type { WorkloadReport } from "@/lib/engine/types";
import type { IntakeResponse } from "@/lib/intake/handler";
import { linesFromIntake, readIntakeOutput } from "@/lib/intake/validate";
import {
  MAX_LINES,
  editLine,
  emptyLine,
  setModel,
  validateDraft,
  type DraftLine,
  type LineErrors,
  type WorkloadDraft,
} from "@/lib/workload/draft";
import { EstimateSummary } from "./estimate-summary";
import { IntakePanel, type IntakeStatus } from "./intake-panel";
import { intakeMessage } from "./intake-messages";
import { LineEditor } from "./line-editor";
import { useStoredDraft } from "./use-stored-draft";

/** The server answers within 25 seconds; this covers the network on top. */
const CLIENT_TIMEOUT_MS = 35_000;
const REASONS = new Set([
  "off",
  "timeout",
  "unavailable",
  "invalid",
  "no-workload",
  "rate-limited",
  "budget-spent",
  "too-long",
  "empty",
]);

const newId = () => crypto.randomUUID();

/** Asks the intake route. Its answer is checked again here, like any input. */
async function requestIntake(description: string): Promise<IntakeResponse> {
  let body: unknown;
  try {
    const response = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    body = await response.json();
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    return { ok: false, reason: timedOut ? "timeout" : "unavailable" };
  }

  const reply = body as Partial<{
    ok: boolean;
    lines: unknown;
    reason: string;
    retryAfterSeconds: number;
  }>;
  if (reply?.ok === true) {
    const read = readIntakeOutput({ lines: reply.lines });
    return read.ok
      ? { ok: true, lines: read.lines }
      : { ok: false, reason: "invalid" };
  }
  if (
    reply?.ok === false &&
    typeof reply.reason === "string" &&
    REASONS.has(reply.reason)
  ) {
    return {
      ok: false,
      reason: reply.reason as Exclude<IntakeResponse, { ok: true }>["reason"],
      retryAfterSeconds:
        typeof reply.retryAfterSeconds === "number"
          ? reply.retryAfterSeconds
          : undefined,
    };
  }
  return { ok: false, reason: "unavailable" };
}

export function WorkloadBuilder() {
  const [draft, save] = useStoredDraft();
  const [status, setStatus] = useState<IntakeStatus>({ kind: "idle" });
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [report, setReport] = useState<{
    result: WorkloadReport;
    lines: DraftLine[];
  } | null>(null);
  const [previousLines, setPreviousLines] = useState<DraftLine[] | null>(null);
  /** Where focus goes after the next render, so keyboard users follow the change. */
  const focusTarget = useRef<"lines" | "error" | "summary" | null>(null);
  const linesHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = null;
    if (target === "lines") linesHeading.current?.focus();
    if (target === "error") {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
    if (target === "summary")
      document.getElementById("summary-heading")?.focus();
  });

  if (!draft) {
    return (
      <p className="border-t border-line-strong pt-6 text-muted">
        Loading your saved workload
      </p>
    );
  }

  /** Any change makes an earlier estimate out of date. */
  const update = (change: (current: WorkloadDraft) => WorkloadDraft) => {
    save(change);
    setReport(null);
  };

  const updateLine = (id: string, change: (line: DraftLine) => DraftLine) => {
    update((current) => ({
      ...current,
      lines: current.lines.map((line) =>
        line.id === id ? change(line) : line,
      ),
    }));
  };

  /** Clears errors on the fields the visitor just changed, and nothing else. */
  const clearErrors = (id: string, fields: string[]) => {
    setErrors((current) => {
      const lineErrors = current[id];
      if (!lineErrors) return current;
      const rest = Object.fromEntries(
        Object.entries(lineErrors).filter(([field]) => !fields.includes(field)),
      );
      return { ...current, [id]: rest };
    });
  };

  const addLine = () => {
    update((current) => ({
      ...current,
      lines: [...current.lines, emptyLine(newId())],
    }));
  };

  const runIntake = async () => {
    setStatus({ kind: "working" });
    const result = await requestIntake(draft.description);
    if (result.ok) {
      setPreviousLines(draft.lines);
      update((current) => ({
        ...current,
        lines: linesFromIntake(result.lines, newId),
      }));
      setErrors({});
      setStatus({ kind: "filled", count: result.lines.length });
      focusTarget.current = "lines";
      return;
    }
    setStatus({
      kind: "failed",
      message: intakeMessage(result.reason, result.retryAfterSeconds),
    });
    // The manual form is the fallback, so make sure there is a line to fill in.
    if (
      draft.lines.length === 0 &&
      result.reason !== "empty" &&
      result.reason !== "too-long"
    ) {
      addLine();
    }
  };

  const undoIntake = () => {
    if (!previousLines) return;
    update((current) => ({ ...current, lines: previousLines }));
    setPreviousLines(null);
    setStatus({ kind: "idle" });
  };

  const calculate = () => {
    const result = validateDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      const count = Object.values(result.errors).reduce(
        (sum, lineErrors) => sum + Object.keys(lineErrors).length,
        0,
      );
      setFormMessage(
        result.message ??
          `${count} ${count === 1 ? "field needs" : "fields need"} fixing. Each one is marked below.`,
      );
      focusTarget.current = "error";
      return;
    }
    setErrors({});
    setFormMessage(null);
    setReport({ result: optimiseWorkload(result.lines), lines: draft.lines });
    focusTarget.current = "summary";
  };

  return (
    <div className="flex flex-col gap-14">
      <IntakePanel
        description={draft.description}
        status={status}
        canUndo={previousLines !== null}
        onDescriptionChange={(description) =>
          update((current) => ({ ...current, description }))
        }
        onSubmit={runIntake}
        onUndo={undoIntake}
      />

      <section aria-labelledby="lines-heading">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
          <div>
            <h2
              id="lines-heading"
              ref={linesHeading}
              tabIndex={-1}
              className="font-display text-title outline-none"
            >
              Your workload
            </h2>
            <p className="mt-2 max-w-[60ch] text-muted">
              One line for each use of a model. It is saved in this browser as
              you type.
            </p>
          </div>
        </div>

        {draft.lines.length === 0 ? (
          <div className="border-t border-line-strong py-8">
            <p className="max-w-[60ch] text-muted">
              No lines yet. Describe your workload above, or add a line and fill
              it in yourself.
            </p>
          </div>
        ) : (
          draft.lines.map((line, index) => (
            <LineEditor
              key={line.id}
              line={line}
              position={index + 1}
              errors={errors[line.id]}
              onChange={(changes) => {
                updateLine(line.id, (current) => editLine(current, changes));
                clearErrors(line.id, Object.keys(changes));
              }}
              onModelChange={(modelId) => {
                updateLine(line.id, (current) => setModel(current, modelId));
                clearErrors(line.id, ["modelId", "inputTokens"]);
              }}
              onRemove={() =>
                update((current) => ({
                  ...current,
                  lines: current.lines.filter((other) => other.id !== line.id),
                }))
              }
            />
          ))
        )}

        <div className="flex flex-col gap-4 border-t border-line-strong pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={addLine}
            disabled={draft.lines.length >= MAX_LINES}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-line-strong bg-raised px-4 text-[0.9375rem] font-semibold text-ink transition-[border-color,transform] duration-150 hover:border-faint active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus aria-hidden="true" className="size-4" />
            {draft.lines.length >= MAX_LINES
              ? `Up to ${MAX_LINES} lines`
              : "Add a line"}
          </button>
          <button
            type="button"
            onClick={calculate}
            className="inline-flex min-h-13 cursor-pointer items-center justify-center rounded-control bg-mint px-6 text-base font-semibold text-on-mint transition-[background-color,transform] duration-150 hover:bg-mint-bright active:scale-[0.97]"
          >
            Calculate savings
          </button>
        </div>
        <p
          role="alert"
          className="mt-3 min-h-6 text-[0.9375rem] text-alert sm:text-right"
        >
          {formMessage}
        </p>
      </section>

      {report && (
        <EstimateSummary report={report.result} lines={report.lines} />
      )}
    </div>
  );
}
