"use client";

import { Plus } from "lucide-react";
import { animate } from "animejs/animation";
import { stagger } from "animejs/utils";
import { useEffect, useRef, useState } from "react";
import { easeOut, useAnimeScope } from "@/components/motion/anime";
import { scrollToAndFocus } from "@/components/motion/scroll";
import { KEEP_REPORT_ID, KeepReport } from "@/components/results/keep-report";
import { ResultsReport } from "@/components/results/results-report";
import { Button } from "@/components/ui/button";
import { optimiseWorkload } from "@/lib/engine/optimise";
import type { WorkloadReport } from "@/lib/engine/types";
import type { IntakeResponse } from "@/lib/intake/handler";
import { linesFromIntake, readIntakeOutput } from "@/lib/intake/validate";
import {
  MAX_LINES,
  editLine,
  emptyDraft,
  emptyLine,
  setModel,
  validateDraft,
  type DraftLine,
  type LineErrors,
  type WorkloadDraft,
} from "@/lib/workload/draft";
import { IntakePanel, type IntakeStatus } from "./intake-panel";
import { intakeMessage } from "./intake-messages";
import { LineEditor } from "./line-editor";
import { useStoredDraft } from "./use-stored-draft";

/** The server answers within 25 seconds; this covers the network on top. */
const CLIENT_TIMEOUT_MS = 35_000;
const REASONS = new Set([
  "off",
  "region",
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

/** Rendered before the saved draft is read, so the page keeps its shape. */
const PLACEHOLDER_DRAFT = emptyDraft();

interface WorkloadBuilderProps {
  /** False when this deployment has nowhere to save reports. */
  savingEnabled: boolean;
  /** False when this deployment cannot send email. */
  emailEnabled: boolean;
}

export function WorkloadBuilder({
  savingEnabled,
  emailEnabled,
}: WorkloadBuilderProps) {
  const [storedDraft, save] = useStoredDraft();
  const loaded = storedDraft !== null;
  const draft = storedDraft ?? PLACEHOLDER_DRAFT;
  const [status, setStatus] = useState<IntakeStatus>({ kind: "idle" });
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [report, setReport] = useState<{
    result: WorkloadReport;
    lines: DraftLine[];
    /** Changes on every calculation, so a share link never outlives its figures. */
    run: number;
  } | null>(null);
  const [previousLines, setPreviousLines] = useState<DraftLine[] | null>(null);
  /** Counts AI fills, so the "Our guess" marks animate once per fill. */
  const [fills, setFills] = useState(0);
  const workspace = useRef<HTMLDivElement>(null);
  /** Where focus goes after the next render, so keyboard users follow the change. */
  const focusTarget = useRef<"lines" | "error" | "summary" | null>(null);
  const linesHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const target = focusTarget.current;
    focusTarget.current = null;
    const element =
      target === "lines"
        ? linesHeading.current
        : target === "error"
          ? document.querySelector<HTMLElement>('[aria-invalid="true"]')
          : target === "summary"
            ? document.getElementById("summary-heading")
            : null;
    if (element) scrollToAndFocus(element);
  });

  // After an AI fill, the guessed values light up one after another, so the
  // visitor sees what to check before they calculate.
  useAnimeScope(
    workspace,
    (reduced) => {
      if (reduced || fills === 0) return;
      animate("[data-guess-tag]", {
        opacity: [0, 1],
        scale: [0.85, 1],
        backgroundColor: ["rgba(79,95,230,0.4)", "rgba(79,95,230,0)"],
        duration: 900,
        delay: stagger(45),
        ease: easeOut,
      });
    },
    [fills],
  );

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
      setFills((count) => count + 1);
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
    setReport({
      result: optimiseWorkload(result.lines),
      lines: draft.lines,
      run: (report?.run ?? 0) + 1,
    });
    focusTarget.current = "summary";
  };

  const guessCount = draft.lines.reduce(
    (sum, line) => sum + line.inferred.length,
    0,
  );

  return (
    <div ref={workspace} className="flex flex-col gap-16" aria-busy={!loaded}>
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
        <div className="flex flex-col gap-12 lg:col-span-8">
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
            <div className="pb-5">
              <p className="annotation">02</p>
              <h2
                id="lines-heading"
                ref={linesHeading}
                tabIndex={-1}
                className="mt-2 font-display text-title outline-none"
              >
                Your workload
              </h2>
              <p className="mt-2 max-w-[60ch] text-muted">
                One line for each use of a model. It is saved in this browser as
                you type.
              </p>
            </div>

            <div className="flex flex-col gap-5">
              {draft.lines.length === 0 ? (
                <div className="sheet flex flex-col items-start gap-4 border-dashed p-6 sm:p-8">
                  <p className="max-w-[54ch] text-muted">
                    No lines yet. Describe your workload above, or add a line
                    and fill it in yourself.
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
                      updateLine(line.id, (current) =>
                        editLine(current, changes),
                      );
                      clearErrors(line.id, Object.keys(changes));
                    }}
                    onModelChange={(modelId) => {
                      updateLine(line.id, (current) =>
                        setModel(current, modelId),
                      );
                      clearErrors(line.id, ["modelId", "inputTokens"]);
                    }}
                    onRemove={() =>
                      update((current) => ({
                        ...current,
                        lines: current.lines.filter(
                          (other) => other.id !== line.id,
                        ),
                      }))
                    }
                  />
                ))
              )}
            </div>

            <Button
              onClick={addLine}
              disabled={draft.lines.length >= MAX_LINES}
              className="mt-5 w-full border-dashed sm:w-auto"
            >
              <Plus aria-hidden="true" className="size-4" />
              {draft.lines.length >= MAX_LINES
                ? `Up to ${MAX_LINES} lines`
                : "Add a line"}
            </Button>
          </section>
        </div>

        <aside aria-label="Estimate" className="lg:col-span-4 lg:col-start-9">
          <div className="sheet flex flex-col gap-6 p-6 lg:sticky lg:top-24">
            <ol className="flex flex-col gap-1 text-[0.9375rem] max-lg:hidden">
              {[
                {
                  target: "intake-heading",
                  label: "Describe it",
                  done: draft.description.trim() !== "",
                },
                {
                  target: "lines-heading",
                  label: "Your workload",
                  done: draft.lines.length > 0,
                },
                {
                  target: "summary-heading",
                  label: "Results",
                  done: report !== null,
                },
              ].map(({ target, label, done }, index) => {
                const marker = (
                  <span
                    aria-hidden="true"
                    className={`grid size-6 place-items-center rounded-cell text-label tabular-nums ${done ? "bg-ink text-ground" : "bg-white/[0.05] text-faint"}`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                );
                const row =
                  "flex min-h-11 items-center gap-3 rounded-control px-2";
                // The estimate step only links once there is an estimate to go to.
                const linked = target !== "summary-heading" || report !== null;
                return (
                  <li key={target}>
                    {linked ? (
                      <a
                        href={`#${target}`}
                        className={`${row} text-muted transition-colors duration-150 hover:bg-white/[0.04] hover:text-ink`}
                      >
                        {marker}
                        {label}
                        {done && <span className="sr-only"> (done)</span>}
                      </a>
                    ) : (
                      <span className={`${row} text-faint`}>
                        {marker}
                        {label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            <dl className="grid grid-cols-2 gap-4 border-line pb-5 max-lg:border-b lg:border-y lg:py-5">
              <div>
                <dt className="text-label text-faint">Lines</dt>
                <dd
                  data-figure
                  className="mt-1 font-display text-4xl font-[320]"
                >
                  {draft.lines.length}
                </dd>
              </div>
              <div>
                <dt className="text-label text-faint">Values to check</dt>
                <dd
                  data-figure
                  className={`mt-1 font-display text-4xl font-[320] ${guessCount > 0 ? "text-ink" : "text-faint"}`}
                >
                  {guessCount}
                </dd>
              </div>
            </dl>

            <div>
              <Button
                tone="primary"
                size="regular"
                onClick={calculate}
                className="w-full"
              >
                Calculate savings
              </Button>
              <p
                role="alert"
                className="mt-3 text-[0.9375rem] text-alert empty:mt-0"
              >
                {formMessage}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {report && (
        <>
          <ResultsReport
            report={report.result}
            lines={report.lines}
            callHref={savingEnabled ? `#${KEEP_REPORT_ID}` : undefined}
          />
          {savingEnabled && (
            <KeepReport
              key={report.run}
              report={report.result}
              lines={report.lines}
              emailEnabled={emailEnabled}
            />
          )}
        </>
      )}
    </div>
  );
}
