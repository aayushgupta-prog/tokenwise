"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      aria-busy={working}
      onSubmit={(event) => {
        event.preventDefault();
        if (!working) onSubmit();
      }}
      className="flex flex-col gap-5"
    >
      <div>
        <p className="annotation">01</p>
        <h2 id="intake-heading" className="mt-2 font-display text-title">
          Describe it
        </h2>
        <p className="mt-2 max-w-[60ch] text-muted">
          Write it the way you would explain it to a colleague. Gemini fills in
          the form and marks every value it had to guess.
        </p>
      </div>

      <div
        className={`sheet flex flex-col gap-3 p-3 transition-[border-color] duration-200 focus-within:border-line-strong sm:p-4 ${working ? "scanning" : ""}`}
      >
        <label htmlFor="description" className="sr-only">
          Describe your workload
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder={EXAMPLE_DESCRIPTION}
          aria-describedby="description-count description-privacy"
          readOnly={working}
          className="w-full resize-y rounded-control border-0 bg-transparent px-2 py-2 text-base leading-relaxed text-ink placeholder:text-faint focus-visible:outline-offset-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p
            id="description-count"
            className="px-2 text-sm text-faint tabular-nums"
          >
            {formatFull(Math.max(0, remaining))} characters left
          </p>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {description.trim() === "" && (
              <Button
                onClick={() => onDescriptionChange(EXAMPLE_DESCRIPTION)}
                className="max-sm:flex-1"
              >
                Use the example
              </Button>
            )}
            <Button
              type="submit"
              tone="primary"
              disabled={working}
              aria-disabled={working}
              className="disabled:cursor-progress max-sm:flex-1"
            >
              {working ? (
                <span aria-hidden="true" className="spinner" />
              ) : (
                <Sparkles aria-hidden="true" className="size-4" />
              )}
              {working ? "Reading your description" : "Fill in the form"}
            </Button>
          </div>
        </div>
      </div>

      <p id="description-privacy" className="max-w-[70ch] text-sm text-faint">
        Your description goes to Google&apos;s Gemini API only when you press
        the button. We do not store it, but Google may use it to improve its
        products and people there may read it. Leave out names, secrets and
        anything confidential.
      </p>

      <div
        role="status"
        aria-live="polite"
        className="min-h-6 text-[0.9375rem]"
      >
        {status.kind === "filled" && (
          <p className="message-in text-ink">
            Filled in {status.count} {status.count === 1 ? "line" : "lines"}.
            Check the values marked &ldquo;Our guess&rdquo; before you
            calculate.
            {canUndo && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={onUndo}
                  className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-ink underline underline-offset-4 hover:text-ink"
                >
                  Undo
                </button>
              </>
            )}
          </p>
        )}
        {status.kind === "failed" && (
          <p className="message-in text-alert">{status.message}</p>
        )}
      </div>
    </form>
  );
}
