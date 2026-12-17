"use client";

import { Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { MODELS, PROVIDERS, TASKS } from "@/lib/catalogue";
import type { ProviderId } from "@/lib/catalogue";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import {
  MAX_LABEL_LENGTH,
  QUALITIES,
  type DraftLine,
  type FieldName,
  type LineErrors,
} from "@/lib/workload/draft";

const providers = Object.entries(PROVIDERS) as [
  ProviderId,
  (typeof PROVIDERS)[ProviderId],
][];

export const inputClass =
  "min-h-11 w-full rounded-control border border-line-strong bg-ground/60 px-3 text-base text-ink placeholder:text-faint shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-faint focus-visible:border-mint/70 focus-visible:bg-ground aria-invalid:border-alert aria-invalid:bg-alert/[0.04] data-[guess=true]:border-dashed data-[guess=true]:border-muted/70";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  guess?: boolean;
  children: (describedBy: string | undefined) => ReactNode;
}

/** A label, the control, and its hint or error, linked for screen readers. */
function Field({ id, label, hint, error, guess, children }: FieldProps) {
  const described = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.9375rem] font-medium text-ink">
          {label}
        </label>
        {guess && <GuessTag />}
      </div>
      {children(described || undefined)}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="message-in text-sm text-alert">
          {error}
        </p>
      )}
    </div>
  );
}

function GuessTag() {
  return (
    <span
      data-guess-tag
      className="inline-flex shrink-0 items-center gap-1.5 rounded-cell border border-dashed border-muted/60 px-1.5 py-0.5 text-label font-medium text-muted"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-fresh" />
      Our guess
    </span>
  );
}

interface LineEditorProps {
  line: DraftLine;
  position: number;
  errors?: LineErrors;
  onChange: (changes: Partial<Omit<DraftLine, "id" | "inferred">>) => void;
  onModelChange: (modelId: string) => void;
  onRemove: () => void;
}

export function LineEditor({
  line,
  position,
  errors = {},
  onChange,
  onModelChange,
  onRemove,
}: LineEditorProps) {
  const base = useId();
  const id = (field: string) => `${base}-${field}`;
  const guess = (field: FieldName) => line.inferred.includes(field);
  const title = line.label.trim() || `Line ${position}`;

  const textField = (
    field: Extract<
      FieldName,
      | "requestsPerMonth"
      | "inputTokens"
      | "outputTokens"
      | "repeatedInputPercent"
      | "deferrablePercent"
    >,
    label: string,
    hint: string,
    suffix?: string,
  ) => (
    <Field
      id={id(field)}
      label={label}
      hint={hint}
      error={errors[field]}
      guess={guess(field)}
    >
      {(describedBy) => (
        <div className="relative">
          <input
            id={id(field)}
            name={field}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={line[field]}
            onChange={(event) => onChange({ [field]: event.target.value })}
            aria-invalid={errors[field] ? true : undefined}
            aria-describedby={describedBy}
            data-guess={guess(field)}
            className={`${inputClass} tabular-nums ${suffix ? "pr-9" : ""}`}
          />
          {suffix && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-faint"
            >
              {suffix}
            </span>
          )}
        </div>
      )}
    </Field>
  );

  return (
    <section
      aria-labelledby={id("title")}
      className="line-card sheet p-5 sm:p-7"
      data-line={line.id}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          {line.label.trim() && (
            <p className="annotation mb-1.5">Line {position}</p>
          )}
          <h3 id={id("title")} className="font-display text-xl text-ink">
            {title}
          </h3>
        </div>
        <Button tone="ghost" onClick={onRemove} className="-mr-2 px-3">
          <Trash2 aria-hidden="true" className="size-4" />
          Remove<span className="sr-only"> {title}</span>
        </Button>
      </div>

      <div className="mt-6 grid gap-x-6 gap-y-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <Field
            id={id("label")}
            label="Name"
            hint="Your own name for this use, such as Support bot."
          >
            {(describedBy) => (
              <input
                id={id("label")}
                type="text"
                maxLength={MAX_LABEL_LENGTH}
                autoComplete="off"
                value={line.label}
                onChange={(event) => onChange({ label: event.target.value })}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}
          </Field>
        </div>

        <div className="md:col-span-7">
          <Field
            id={id("modelId")}
            label="Current model"
            error={errors.modelId}
            guess={guess("modelId")}
          >
            {(describedBy) => (
              <select
                id={id("modelId")}
                value={line.modelId}
                onChange={(event) => onModelChange(event.target.value)}
                aria-invalid={errors.modelId ? true : undefined}
                aria-describedby={describedBy}
                data-guess={guess("modelId")}
                className={inputClass}
              >
                <option value="">Choose a model</option>
                {providers.map(([providerId, provider]) => (
                  <optgroup key={providerId} label={provider.name}>
                    {MODELS.filter(
                      (model) => model.provider === providerId,
                    ).map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name}
                        {model.role === "legacy" ? " (older)" : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="md:col-span-5">
          <Field id={id("task")} label="Task" guess={guess("task")}>
            {(describedBy) => (
              <select
                id={id("task")}
                value={line.task}
                onChange={(event) =>
                  onChange({ task: event.target.value as DraftLine["task"] })
                }
                aria-describedby={describedBy}
                data-guess={guess("task")}
                className={inputClass}
              >
                {TASKS.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="md:col-span-7">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span
                className="text-[0.9375rem] font-medium text-ink"
                aria-hidden="true"
              >
                Quality you need
              </span>
              {guess("quality") && <GuessTag />}
            </div>
            <ChoiceGroup
              label={`Quality you need for ${title}`}
              options={QUALITIES.map((quality) => ({
                value: quality.id,
                label: quality.name,
              }))}
              value={line.quality}
              onChange={(quality) => onChange({ quality })}
            />
          </div>
        </div>

        <p className="annotation border-t border-line pt-5 md:col-span-12">
          Volume
        </p>
        <div className="md:col-span-4">
          {textField(
            "requestsPerMonth",
            "Requests a month",
            "API calls, such as 40k.",
          )}
        </div>
        <div className="md:col-span-4">
          {textField(
            "inputTokens",
            "Input tokens per request",
            "Prompt, context and history.",
          )}
        </div>
        <div className="md:col-span-4">
          {textField(
            "outputTokens",
            "Output tokens per request",
            "The model's answer.",
          )}
        </div>

        <p className="annotation border-t border-line pt-5 md:col-span-12">
          Shape of the traffic
        </p>
        <div className="md:col-span-6">
          {textField(
            "repeatedInputPercent",
            "Repeated input",
            "Share of input that is the same every time, like a system prompt.",
            "%",
          )}
        </div>
        <div className="md:col-span-6">
          {textField(
            "deferrablePercent",
            "Can wait a day",
            "Share of requests nobody is waiting on, like nightly jobs.",
            "%",
          )}
        </div>

        <div className="flex flex-col gap-1 border-t border-line pt-3 md:col-span-12 md:flex-row md:gap-8">
          <Checkbox
            label="Already uses prompt caching"
            checked={line.cachesToday}
            guess={guess("cachesToday")}
            onChange={(cachesToday) => onChange({ cachesToday })}
          />
          <Checkbox
            label="Already uses a batch API"
            checked={line.batchesToday}
            guess={guess("batchesToday")}
            onChange={(batchesToday) => onChange({ batchesToday })}
          />
        </div>
      </div>
    </section>
  );
}

function Checkbox({
  label,
  checked,
  guess,
  onChange,
}: {
  label: string;
  checked: boolean;
  guess: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem] text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 cursor-pointer accent-mint"
      />
      {label}
      {guess && <GuessTag />}
    </label>
  );
}
