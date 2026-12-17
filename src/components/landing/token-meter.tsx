"use client";

import { useState, type CSSProperties } from "react";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { StopSlider } from "@/components/ui/stop-slider";
import { sectionIds } from "@/config/site";
import { formatCompact, formatFull } from "@/lib/format/number";
import {
  measureTokenVolume,
  type RequestShape,
  type TokenParts,
} from "@/lib/workload/token-volume";
import { RequestWall, WALL_ROWS } from "./request-wall";

const requestStops = [
  1_000, 2_500, 5_000, 10_000, 20_000, 40_000, 75_000, 100_000, 250_000,
  500_000, 1_000_000, 2_500_000, 6_000_000, 10_000_000,
];
const inputStops = [
  100, 250, 500, 800, 1_200, 1_800, 2_400, 4_000, 6_000, 10_000, 20_000, 50_000,
  100_000,
];
const outputStops = [10, 25, 50, 100, 200, 300, 500, 800, 1_500, 3_000, 8_000];
const shareStops = Array.from({ length: 20 }, (_, step) => (step * 5) / 100);

const examples: { name: string; shape: RequestShape }[] = [
  {
    name: "Support chat",
    shape: {
      requestsPerMonth: 40_000,
      inputTokens: 2_400,
      outputTokens: 300,
      repeatedInputShare: 0.75,
    },
  },
  {
    name: "Document Q&A",
    shape: {
      requestsPerMonth: 100_000,
      inputTokens: 6_000,
      outputTokens: 500,
      repeatedInputShare: 0.2,
    },
  },
  {
    name: "Ticket tagging",
    shape: {
      requestsPerMonth: 6_000_000,
      inputTokens: 800,
      outputTokens: 10,
      repeatedInputShare: 0.5,
    },
  },
];

const billingModes = [
  { value: "sent", label: "As sent today" },
  { value: "cached", label: "With caching" },
] as const;

type BillingMode = (typeof billingModes)[number]["value"];

const partRows: { key: keyof TokenParts; label: string; swatch: string }[] = [
  { key: "repeatedInput", label: "Repeated input", swatch: "bg-repeated" },
  { key: "newInput", label: "New input", swatch: "bg-fresh" },
  { key: "output", label: "Output", swatch: "bg-output" },
];

const formatShare = (share: number) => `${Math.round(share * 100)}%`;

function isSameShape(a: RequestShape, b: RequestShape): boolean {
  return (Object.keys(a) as (keyof RequestShape)[]).every(
    (key) => a[key] === b[key],
  );
}

function describeRepetition(repeated: number, mode: BillingMode): string {
  if (repeated === 0) {
    return "No input repeats here, so prompt caching would save nothing.";
  }
  const amount = formatCompact(repeated);
  return mode === "cached"
    ? `Where caching is offered, nearly all of those ${amount} tokens can be billed at a lower rate.`
    : `About ${amount} tokens a month are the same text, sent again with every request.`;
}

export function TokenMeter() {
  const [shape, setShape] = useState(examples[0].shape);
  const [mode, setMode] = useState<BillingMode>("sent");
  const [transition, setTransition] = useState<"sweep" | "direct">("sweep");
  const { perRequest, perMonth } = measureTokenVolume(shape);
  const activeExample =
    examples.find((example) => isSameShape(example.shape, shape))?.name ?? null;

  const update = (field: keyof RequestShape) => (value: number) => {
    setTransition("direct");
    setShape((current) => ({ ...current, [field]: value }));
  };

  return (
    <section
      id={sectionIds.meter}
      aria-labelledby="meter-heading"
      className="wrap relative mt-10 md:mt-12"
    >
      {/* One light source behind the instrument. Static. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 -z-10 h-[28rem] w-[60%] rounded-full bg-mint/[0.07] blur-[90px]"
      />
      <div
        data-enter
        style={{ "--enter": 5 } as CSSProperties}
        data-lit
        className="glass max-sm:-mx-(--gutter) max-sm:rounded-none max-sm:border-x-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-white/[0.06] px-1.5 py-2 sm:px-5 sm:py-2.5">
          <h2 id="meter-heading" className="sr-only">
            Token meter
          </h2>
          <ChoiceGroup
            label="Example workloads"
            options={examples.map(({ name }) => ({ value: name, label: name }))}
            value={activeExample}
            onChange={(name) => {
              const example = examples.find((item) => item.name === name);
              if (!example) return;
              setTransition("sweep");
              setShape(example.shape);
            }}
          />
          <ChoiceGroup
            label="How repeated input is billed"
            options={billingModes}
            value={mode}
            onChange={(next) => {
              setTransition("sweep");
              setMode(next);
            }}
          />
        </div>

        <div className="grid gap-x-10 gap-y-6 p-4 sm:p-6 lg:grid-cols-12 lg:p-8">
          <div className="min-w-0 lg:col-span-8">
            <RequestWall
              parts={perRequest}
              cached={mode === "cached"}
              transition={transition}
            />
          </div>
          <div className="flex flex-col justify-between gap-6 lg:col-span-4 lg:border-l lg:border-white/[0.06] lg:pl-8">
            <div>
              <p className="annotation">Repeated input, per month</p>
              <p
                aria-hidden="true"
                data-figure
                className="mt-3 font-display text-metric text-mint"
              >
                {formatCompact(perMonth.repeatedInput)}
              </p>
              <p
                aria-live="polite"
                className="mt-4 min-h-[4lh] text-lead text-ink sm:min-h-[3lh]"
              >
                {describeRepetition(perMonth.repeatedInput, mode)}
              </p>
            </div>
            <ul
              aria-label="Colours in the wall"
              className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted"
            >
              {partRows.map(({ key, label, swatch }) => (
                <li key={key} className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2.5 rounded-cell ${swatch}`}
                  />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-x-20 gap-y-12 border-b border-line px-1 pt-10 pb-16 md:pt-14 md:pb-24 lg:grid-cols-12">
        <div className="grid content-start gap-x-12 gap-y-3 sm:grid-cols-2 lg:col-span-7">
          <StopSlider
            label="Requests a month"
            stops={requestStops}
            value={shape.requestsPerMonth}
            format={formatFull}
            onChange={update("requestsPerMonth")}
          />
          <StopSlider
            label="Input tokens per request"
            stops={inputStops}
            value={shape.inputTokens}
            format={formatFull}
            onChange={update("inputTokens")}
          />
          <StopSlider
            label="Input that repeats every time"
            stops={shareStops}
            value={shape.repeatedInputShare}
            format={formatShare}
            onChange={update("repeatedInputShare")}
          />
          <StopSlider
            label="Output tokens per request"
            stops={outputStops}
            value={shape.outputTokens}
            format={formatFull}
            onChange={update("outputTokens")}
          />
        </div>

        <div className="lg:col-span-5">
          <table className="w-full text-left text-sm tabular-nums min-[375px]:text-base">
            <caption className="sr-only">
              Tokens per request and per month
            </caption>
            <thead className="text-sm text-faint">
              <tr>
                <th scope="col" className="pb-3 font-medium">
                  Tokens
                </th>
                <th scope="col" className="pb-3 text-right font-medium">
                  Per request
                </th>
                <th scope="col" className="pb-3 text-right font-medium">
                  Per month
                </th>
              </tr>
            </thead>
            <tbody>
              {partRows.map(({ key, label, swatch }) => (
                <tr key={key} className="border-t border-line">
                  <th scope="row" className="py-3 font-medium">
                    <span
                      aria-hidden="true"
                      className={`mr-2.5 inline-block size-2.5 rounded-cell ${swatch}`}
                    />
                    {label}
                  </th>
                  <td className="py-3 text-right">
                    {formatFull(perRequest[key])}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {formatCompact(perMonth[key])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-faint">
            The wall shows {WALL_ROWS} requests. You send{" "}
            {formatFull(shape.requestsPerMonth - WALL_ROWS)} more each month.
          </p>
        </div>
      </div>
    </section>
  );
}
