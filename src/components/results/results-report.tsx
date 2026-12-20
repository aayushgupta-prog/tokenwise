"use client";

import { animate } from "animejs/animation";
import { useRef } from "react";
import { CountUp } from "@/components/motion/count-up";
import { buttonClass } from "@/components/ui/button-styles";
import { easeOut, useAnimeScope } from "@/components/motion/anime";
import { useScrollScene } from "@/components/motion/scroll";
import { sectionIds, site } from "@/config/site";
import { PRICES_CHECKED_ON, TASKS } from "@/lib/catalogue";
import {
  COMMITTED_DISCOUNT,
  EASY_SHARE,
  HIGH_SAVING,
  LOW_SAVING,
  MAX_CACHE_HIT_RATE,
  MIN_SWITCH_GAIN,
} from "@/lib/engine/assumptions";
import type { WorkloadReport } from "@/lib/engine/types";
import { formatCalendarDate } from "@/lib/format/date";
import { formatShare, formatUsd } from "@/lib/format/money";
import { isEfficient, savingShare } from "@/lib/report/explain";
import type { DraftLine } from "@/lib/workload/draft";
import { LeverChart } from "./lever-chart";
import { LineResultCard } from "./line-result-card";

interface ResultsReportProps {
  report: WorkloadReport;
  lines: readonly DraftLine[];
  /** Where "Ask for a call" goes, when this page can take the request. */
  callHref?: string;
  /** Set on a shared report: when it was saved and which prices it used. */
  shared?: { createdAt: string; pricesCheckedOn: string };
}

/** The judgements behind this report, limited to the ones that applied. */
function assumptionsUsed(report: WorkloadReport, lines: readonly DraftLine[]) {
  const notes = [
    `A different model is suggested only when it cuts the line's bill by at least ${formatShare(MIN_SWITCH_GAIN)}.`,
  ];
  if (report.savingByLever.caching > 0) {
    notes.push(
      `Caching assumes at most ${formatShare(MAX_CACHE_HIT_RATE)} of repeated input is read from the cache, because deploys and prompt edits miss it.`,
    );
  }
  const routedTasks = new Set(
    report.lines
      .map((result, index) =>
        result.steps.some((step) => step.lever === "routing" && step.saving > 0)
          ? lines[index].task
          : null,
      )
      .filter((task) => task !== null),
  );
  for (const task of routedTasks) {
    const name = TASKS.find((entry) => entry.id === task)?.name ?? task;
    notes.push(
      `Routing assumes ${formatShare(EASY_SHARE[task])} of ${name.toLowerCase()} requests are easy enough for a smaller model.`,
    );
  }
  if (report.committedSaving > 0) {
    notes.push(
      `${site.company}'s commitment is assumed at ${formatShare(COMMITTED_DISCOUNT)} off list price.`,
    );
  }
  return notes;
}

export function ResultsReport({
  report,
  lines,
  callHref,
  shared,
}: ResultsReportProps) {
  const root = useRef<HTMLElement>(null);
  const share = savingShare(report);
  const afterRatio =
    report.currentCost > 0 ? report.optimisedCost / report.currentCost : 1;

  // The "after" bar starts as long as today's bill and shrinks to its value,
  // so the change itself is what moves.
  useAnimeScope(
    root,
    (reduced) => {
      if (reduced) return;
      animate("[data-after-bar]", {
        scaleX: [1 / Math.max(afterRatio, 0.001), 1],
        duration: 1100,
        delay: 250,
        ease: easeOut,
      });
    },
    [report],
  );

  // Line cards below the screen settle in as the reader reaches them. GSAP
  // moves only the card's outer box; Anime.js keeps the figures and bars.
  useScrollScene(
    root,
    ({ gsap, ScrollTrigger }, element) => {
      const cards = [
        ...element.querySelectorAll<HTMLElement>("[data-line-card]"),
      ].filter((card) => card.getBoundingClientRect().top > window.innerHeight);
      if (cards.length === 0) return;
      gsap.set(cards, { opacity: 0, y: 12 });
      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "power3.out",
            stagger: 0.06,
          }),
      });
    },
    [report],
  );

  return (
    <section
      ref={root}
      aria-labelledby="summary-heading"
      className="flex flex-col gap-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!shared && <p className="annotation">03</p>}
          <h2
            id="summary-heading"
            tabIndex={-1}
            className="mt-2 font-display text-title outline-none"
          >
            {shared ? "The estimate" : "Your estimate"}
          </h2>
        </div>
        <p className="max-w-[46ch] text-sm text-faint">
          {shared
            ? `Saved ${formatCalendarDate(shared.createdAt.slice(0, 10))}, from each provider's published list prices as checked ${formatCalendarDate(shared.pricesCheckedOn)}.`
            : `Worked out in your browser, from each provider's published list prices, last checked ${formatCalendarDate(PRICES_CHECKED_ON)}.`}
        </p>
      </div>

      <div className="panel p-6 sm:p-8 lg:p-10">
        <dl className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Spend today, per month</dt>
            <dd className="mt-2 font-display text-metric text-ink">
              <CountUp value={report.currentCost} format={formatUsd} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">After changes, per month</dt>
            <dd className="mt-2 font-display text-metric text-ink">
              <CountUp value={report.optimisedCost} format={formatUsd} />
            </dd>
          </div>
          <div className="md:border-l md:border-white/[0.07] md:pl-10">
            <dt className="text-sm text-muted">Saving per year</dt>
            <dd className="mt-2 font-display text-metric text-ink">
              <CountUp value={report.annualSaving} format={formatUsd} />
            </dd>
            <dd className="mt-2 text-[0.9375rem] text-muted">
              <span data-figure className="text-ink">
                {formatShare(share)}
              </span>{" "}
              less each month, {formatUsd(report.monthlySaving)} a month
            </dd>
          </div>
        </dl>

        <div aria-hidden="true" className="mt-10 flex flex-col gap-3">
          <div className="grid grid-cols-[5.5rem_1fr] items-center gap-4 text-sm text-muted">
            Today
            <div className="h-1.5 rounded-full bg-fresh" />
          </div>
          <div className="grid grid-cols-[5.5rem_1fr] items-center gap-4 text-sm text-muted">
            After
            <div className="h-1.5">
              <div
                data-after-bar
                className="h-full origin-left rounded-full bg-ink"
                style={{ width: `max(3px, ${afterRatio * 100}%)` }}
              />
            </div>
          </div>
        </div>
      </div>

      {report.band === "high" && (
        <div className="sheet grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <h3 className="text-title text-ink">
              Over {formatUsd(HIGH_SAVING)} a month: {site.company} can take you
              further
            </h3>
            <p className="mt-3 max-w-[62ch] text-muted">
              {site.company} buys committed capacity and runs the routing for
              you. On the plan above, a commitment, assumed at{" "}
              {formatShare(COMMITTED_DISCOUNT)} off list price, would save
              another{" "}
              <span data-figure className="text-ink">
                {formatUsd(report.committedSaving)}
              </span>{" "}
              a month. It is kept out of every figure above.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted lg:col-span-4 lg:justify-end">
            {callHref && (
              <a href={callHref} className={buttonClass("primary", "compact")}>
                Ask for a call
              </a>
            )}
            <a
              href={`/#${sectionIds.questions}`}
              className="font-semibold text-accent-ink underline underline-offset-4 hover:text-ink"
            >
              What {site.company} gets out of this
            </a>
          </div>
        </div>
      )}

      {report.band === "low" && (
        <div className="sheet p-6 sm:p-8">
          <h3 className="text-title text-ink">
            {isEfficient(report)
              ? "Your setup is already efficient"
              : "There is little to save at this size"}
          </h3>
          <p className="mt-3 max-w-[62ch] text-muted">
            {isEfficient(report) &&
              "It is already close to the cheapest that meets your needs. "}
            We found{" "}
            <span data-figure className="text-ink">
              {formatUsd(report.monthlySaving)}
            </span>{" "}
            a month to save, less than {formatUsd(LOW_SAVING)}, and we will not
            round that up.
            {!isEfficient(report) &&
              " The changes below are real, but testing them may cost you more than they save."}
          </p>
        </div>
      )}

      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-title text-ink">Where the saving comes from</h3>
          <p className="mt-3 max-w-[40ch] text-muted">
            Each change starts from the bill the one before it left, so the
            steps add up to the total and nothing is counted twice.
          </p>
        </div>
        <div className="lg:col-span-8">
          <LeverChart report={report} />
        </div>
      </div>

      <div>
        <h3 className="text-title text-ink">Line by line</h3>
        <div className="mt-5 grid gap-5">
          {report.lines.map((result, index) => (
            <div key={lines[index].id} data-line-card>
              <LineResultCard
                line={lines[index]}
                result={result}
                position={index + 1}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-6">
        <h3 className="text-[0.9375rem] font-medium text-ink">
          Judgements this estimate uses
        </h3>
        <ul className="mt-3 grid gap-2 text-sm text-faint md:grid-cols-2">
          {assumptionsUsed(report, lines).map((note) => (
            <li key={note} className="max-w-[62ch]">
              {note}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
