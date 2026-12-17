"use client";

import { MAX_DESCRIPTION_LENGTH } from "@/lib/workload/draft";
import { formatFull } from "@/lib/format/number";

/** The brief's own example, so a visitor can see the helper work before typing. */
export const EXAMPLE_DESCRIPTION =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export type IntakeStatus =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "filled"; count: number }
  | { kind: "failed"; message: string };

interface IntakePanelProps {
  description: string;
  status: IntakeStatus;
  canUndo: boolean;
  onDescriptionChange: (description: string) => void;
  onSubmit: () => void;
  onUndo: () => void;
}

export function IntakePanel({
  description,
  status,
  canUndo,
  onDescriptionChange,
  onSubmit,
  onUndo,
}: IntakePanelProps) {
  const working = status.kind === "working";
  const remaining = MAX_DESCRIPTION_LENGTH - description.length;

  return (
    <form
      aria-labelledby="intake-heading"
      onSubmit={(event) => {
        event.preventDefault();
        if (!working) onSubmit();
      }}
      className="grid gap-x-6 gap-y-4 border-t border-line-strong pt-6 md:grid-cols-12"
    >
      <div className="md:col-span-4">
        <h2 id="intake-heading" className="font-display text-title">
          Describe it
        </h2>
        <p className="mt-3 max-w-[38ch] text-muted">
          Write it the way you would explain it to a colleague. Claude fills in
          the form and marks every value it had to guess.
        </p>
        <p className="mt-3 max-w-[38ch] text-sm text-faint">
          Your description goes to Anthropic&apos;s API only when you press the
          button. We do not store it.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:col-span-8">
        <label htmlFor="description" className="sr-only">
          Describe your workload
        </label>
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder={EXAMPLE_DESCRIPTION}
          aria-describedby="description-count"
          className="w-full resize-y rounded-control border border-line-strong bg-surface px-4 py-3 text-base leading-relaxed text-ink placeholder:text-faint transition-[border-color] duration-150 hover:border-faint"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p id="description-count" className="text-sm text-faint tabular-nums">
            {formatFull(Math.max(0, remaining))} characters left
          </p>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {description.trim() === "" && (
              <button
                type="button"
                onClick={() => onDescriptionChange(EXAMPLE_DESCRIPTION)}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-raised px-4 text-[0.9375rem] font-semibold text-ink transition-[border-color,transform] duration-150 hover:border-faint active:scale-[0.97] max-sm:flex-1"
              >
                Use the example
              </button>
            )}
            <button
              type="submit"
              disabled={working}
              aria-disabled={working}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control bg-mint px-5 text-[0.9375rem] font-semibold text-on-mint transition-[background-color,transform] duration-150 hover:bg-mint-bright active:scale-[0.97] disabled:cursor-progress disabled:opacity-70 max-sm:flex-1"
            >
              {working ? "Reading your description" : "Fill in the form"}
            </button>
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="min-h-6 text-[0.9375rem]"
        >
          {status.kind === "filled" && (
            <p className="text-ink">
              Filled in {status.count} {status.count === 1 ? "line" : "lines"}.
              Check the values marked &ldquo;Our guess&rdquo; before you
              calculate.
              {canUndo && (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={onUndo}
                    className="cursor-pointer font-semibold text-mint underline underline-offset-4 hover:text-mint-bright"
                  >
                    Undo
                  </button>
                </>
              )}
            </p>
          )}
          {status.kind === "failed" && (
            <p className="text-alert">{status.message}</p>
          )}
        </div>
      </div>
    </form>
  );
}
