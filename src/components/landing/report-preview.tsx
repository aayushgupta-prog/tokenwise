"use client";

import { Check } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { InView } from "@/components/ui/in-view";
import { sectionIds } from "@/config/site";
import { formatFull } from "@/lib/format/number";
import {
  exampleLines,
  lineSavings,
  summarise,
  type ExampleLine,
  type WaterfallStep,
} from "./report-example";

const summary = summarise(exampleLines);
const dollars = (amount: number) => `$${formatFull(amount)}`;

function Waterfall({ steps }: { steps: WaterfallStep[] }) {
  const scale = steps[0].amount;
  return (
    <div>
      <p id="waterfall-title" className="text-muted">
        How each change lowers the monthly bill
      </p>
      <ol
        aria-labelledby="waterfall-title"
        className="mt-5 grid gap-y-3 sm:gap-y-2.5"
      >
        {steps.map((step, index) => (
          <li
            key={step.label}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[0.9375rem] font-medium sm:grid-cols-[7rem_1fr_4.25rem]"
          >
            <span>{step.label}</span>
            <span className="text-right tabular-nums sm:order-last">
              {step.kind === "saving" && "−"}
              {dollars(step.amount)}
            </span>
            <span
              aria-hidden="true"
              className="relative h-2.5 max-sm:col-span-2 sm:h-3"
            >
              <span
                className={`draw-x absolute inset-y-0 rounded-r-[3px] ${step.kind === "saving" ? "bg-accent" : "bg-fresh"}`}
                style={
                  {
                    left: `${(step.start / scale) * 100}%`,
                    width: `${(step.amount / scale) * 100}%`,
                    "--step": index,
                  } as CSSProperties
                }
              />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LineDetail({ line, shown }: { line: ExampleLine; shown: boolean }) {
  return (
    <div
      className={`col-start-1 row-start-1 grid gap-x-12 gap-y-6 px-5 py-7 md:px-8 md:py-9 lg:grid-cols-[1fr_1.6fr] ${shown ? "" : "invisible"}`}
    >
      <div>
        <h3 className="text-title">{line.name}</h3>
        <p className="mt-1 text-faint">Your bar: {line.need}</p>
        <p className="mt-3 max-w-[48ch] text-muted">{line.reason}</p>
      </div>
      <table className="w-full text-left text-[0.9375rem]">
        <caption className="pb-2 text-left text-muted">
          Top three models, before caching and batch
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Model</th>
            <th scope="col">Quality for this task</th>
            <th scope="col">Trade-off</th>
            <th scope="col">Cost a month</th>
          </tr>
        </thead>
        <tbody>
          {line.options.map((option) => (
            <tr
              key={option.name}
              className={`border-t border-line ${option.picked ? "text-ink" : "text-muted"}`}
            >
              <th scope="row" className="py-3 pr-3 font-medium">
                {option.name}
                {option.picked && (
                  <span className="ml-2.5 inline-flex items-center gap-1 text-sm text-ink">
                    <Check aria-hidden="true" className="size-3.5" />
                    Picked
                  </span>
                )}
                <span className="block text-sm font-normal text-muted sm:hidden">
                  {option.quality}. {option.tradeOff}
                </span>
              </th>
              <td className="py-3 pr-3 max-sm:hidden">{option.quality}</td>
              <td className="py-3 pr-3 max-sm:hidden">{option.tradeOff}</td>
              <td className="py-3 text-right font-medium tabular-nums">
                {dollars(option.monthlyCost)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReportPreview() {
  const [selected, setSelected] = useState(0);

  return (
    <section id={sectionIds.report} className="pt-28 md:pt-44">
      <div className="wrap grid gap-x-10 gap-y-5 lg:grid-cols-12 lg:items-end">
        <h2 className="text-headline lg:col-span-7">
          A report you can take to the budget meeting
        </h2>
        <p className="max-w-[46ch] text-lead text-muted lg:col-span-4 lg:col-start-9">
          Every line gets a change, a reason and the options it was chosen over.
          Lines that are fine as they are say so.
        </p>
      </div>

      <InView className="wrap mt-12 md:mt-16">
        <figure className="panel overflow-hidden">
          <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line px-5 py-3.5 text-sm md:px-8">
            <span className="font-medium text-ink">Report preview</span>
            <span className="text-muted">
              Made-up figures, not real prices. Your own are on the estimate
              page.
            </span>
          </figcaption>

          <dl className="grid border-b border-line md:grid-cols-[1fr_1fr_1.7fr]">
            <div className="px-5 pt-6 md:px-8 md:py-8">
              <dt className="text-muted">A month today</dt>
              <dd
                data-figure
                className="mt-2 font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-none font-[320] tracking-[-0.02em]"
              >
                {dollars(summary.current)}
              </dd>
            </div>
            <div className="px-5 pt-5 md:border-l md:border-line md:px-8 md:py-8">
              <dt className="text-muted">A month optimised</dt>
              <dd
                data-figure
                className="mt-2 font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-none font-[320] tracking-[-0.02em]"
              >
                {dollars(summary.optimised)}
              </dd>
            </div>
            <div className="px-5 py-5 md:border-l md:border-line md:px-8 md:py-8">
              <dt className="text-muted">Saved a year</dt>
              <dd
                data-figure
                className="mt-2 font-display text-metric text-ink"
              >
                {dollars(summary.annualSavings)}
              </dd>
            </div>
          </dl>

          <div className="grid lg:grid-cols-[1.15fr_1fr]">
            <div className="px-5 py-7 md:px-8 md:py-9">
              <Waterfall steps={summary.steps} />
            </div>
            <div
              role="group"
              aria-label="Workload lines"
              className="border-line max-lg:border-t lg:border-l"
            >
              {exampleLines.map((item, index) => {
                const saved = lineSavings(item);
                return (
                  <button
                    key={item.name}
                    type="button"
                    aria-pressed={index === selected}
                    onClick={() => setSelected(index)}
                    className="relative grid w-full cursor-pointer grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 border-b border-line px-5 py-5 text-left transition-colors duration-150 last:border-b-0 hover:bg-raised/60 aria-pressed:bg-raised md:px-8 lg:py-6.5"
                  >
                    <span className="font-display text-lg font-medium">
                      {item.name}
                    </span>
                    <span
                      className={`text-right font-medium tabular-nums ${saved > 0 ? "text-ink" : "text-muted"}`}
                    >
                      {saved > 0 ? `−${dollars(saved)}` : "Nothing to save"}
                    </span>
                    <span className="text-muted">{item.change}</span>
                    <span className="text-right text-muted tabular-nums">
                      of {dollars(item.currentCost)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* All panels share one cell, so switching never moves the page. */}
          <div className="grid border-t border-line">
            {exampleLines.map((item, index) => (
              <LineDetail
                key={item.name}
                line={item}
                shown={index === selected}
              />
            ))}
          </div>
        </figure>
      </InView>
    </section>
  );
}
