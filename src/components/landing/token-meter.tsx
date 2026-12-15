"use client";

import { useState } from "react";
import { StopSlider } from "@/components/ui/stop-slider";
import { sectionIds } from "@/config/site";
import { formatCompact, formatFull } from "@/lib/format/number";
import {
  fitToSquares,
  measureTokenVolume,
  type RequestShape,
  type TokenParts,
} from "@/lib/workload/token-volume";
import { BOARD_SIZE, partStyles, RequestBoard } from "./request-board";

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

const partKeys = Object.keys(partStyles) as (keyof TokenParts)[];

const formatShare = (share: number) => `${Math.round(share * 100)}%`;

function isSameShape(a: RequestShape, b: RequestShape): boolean {
  return (Object.keys(a) as (keyof RequestShape)[]).every(
    (key) => a[key] === b[key],
  );
}

export function TokenMeter() {
  const [shape, setShape] = useState(examples[0].shape);
  const { perRequest, perMonth } = measureTokenVolume(shape);
  const { tokensPerSquare, squares } = fitToSquares(perRequest, BOARD_SIZE);

  const update = (field: keyof RequestShape) => (value: number) =>
    setShape((current) => ({ ...current, [field]: value }));

  return (
    <section
      id={sectionIds.meter}
      aria-labelledby="meter-heading"
      className="on-petrol scroll-mt-0 bg-petrol text-on-petrol"
    >
      <div className="wrap grid gap-x-16 gap-y-10 py-10 md:py-14 lg:grid-cols-[1fr_1.45fr]">
        <div>
          <h2 id="meter-heading" className="text-2xl tracking-tight">
            One request, drawn to scale
          </h2>
          <div
            role="group"
            aria-label="Example workloads"
            className="mt-5 flex flex-wrap gap-2"
          >
            {examples.map((example) => {
              const active = isSameShape(example.shape, shape);
              return (
                <button
                  key={example.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setShape(example.shape)}
                  className={`min-h-11 cursor-pointer rounded-control border px-3.5 font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
                    active
                      ? "border-on-petrol bg-on-petrol text-ink"
                      : "border-on-petrol-muted/60 hover:bg-petrol-deep"
                  }`}
                >
                  {example.name}
                </button>
              );
            })}
          </div>
          <div className="mt-6 grid gap-1">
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
        </div>

        <div className="flex flex-col">
          <p className="min-h-[4lh] text-xl leading-snug font-semibold tracking-tight min-[375px]:min-h-[3lh] min-[375px]:text-2xl sm:min-h-[2lh] md:text-[1.75rem]">
            {perMonth.repeatedInput > 0
              ? `About ${formatCompact(perMonth.repeatedInput)} tokens a month are the same text, sent again with every request.`
              : "No input repeats here, so prompt caching would save nothing."}
          </p>
          <div className="mt-6">
            <RequestBoard squares={squares} />
          </div>
          <table className="mt-6 w-full text-left text-sm tabular-nums min-[375px]:text-[0.9375rem] sm:text-base">
            <caption className="pb-3 text-left text-on-petrol-muted">
              One square is {formatFull(tokensPerSquare)}{" "}
              {tokensPerSquare === 1 ? "token" : "tokens"}, rounded up
            </caption>
            <thead className="text-sm text-on-petrol-muted">
              <tr>
                <th scope="col" className="py-2 font-medium">
                  Tokens
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Per request
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Per month
                </th>
              </tr>
            </thead>
            <tbody>
              {partKeys.map((part) => (
                <tr key={part} className="border-t border-petrol-line">
                  <th scope="row" className="py-2.5 font-medium">
                    <span
                      aria-hidden="true"
                      className={`mr-2.5 inline-block size-3 rounded-square ${partStyles[part].fill}`}
                    />
                    {partStyles[part].label}
                  </th>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    {formatFull(perRequest[part])}
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                    {formatCompact(perMonth[part])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
