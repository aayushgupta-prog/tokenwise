import { findModel } from "@/lib/catalogue";
import type { WorkloadReport } from "@/lib/engine/types";
import type { DraftLine } from "@/lib/workload/draft";

const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Cents only where they matter, so small bills do not round to $0. */
export function formatUsd(value: number): string {
  return value >= 100 ? wholeDollars.format(value) : cents.format(value);
}

interface EstimateSummaryProps {
  report: WorkloadReport;
  lines: readonly DraftLine[];
}

export function EstimateSummary({ report, lines }: EstimateSummaryProps) {
  const figures = [
    { label: "Spend today, per month", value: report.currentCost },
    { label: "After changes, per month", value: report.optimisedCost },
    { label: "Saving per year", value: report.annualSaving, money: true },
  ];

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-frame border border-line-strong bg-surface p-6 sm:p-8"
    >
      <h2
        id="summary-heading"
        tabIndex={-1}
        className="font-display text-title outline-none"
      >
        Your estimate
      </h2>
      {report.band === "low" && (
        <p className="mt-3 max-w-[60ch] text-muted">
          Your setup is already close to the cheapest that meets your needs. We
          found less than $50 a month to save, and we will not round that up.
        </p>
      )}

      <dl className="mt-6 grid gap-6 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label} className="border-t border-line pt-3">
            <dt className="text-sm text-muted">{figure.label}</dt>
            <dd
              className={`mt-1 font-display text-title tabular-nums ${figure.money ? "text-mint" : "text-ink"}`}
            >
              {formatUsd(figure.value)}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="mt-8 divide-y divide-line border-t border-line">
        {report.lines.map((result, index) => {
          const line = lines[index];
          const current = findModel(line.modelId).name;
          const recommended = findModel(result.recommendedModelId).name;
          const routed = result.routedModelId
            ? findModel(result.routedModelId).name
            : null;
          return (
            <li
              key={line.id}
              className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between sm:gap-6"
            >
              <span className="font-medium text-ink">
                {line.label.trim() || `Line ${index + 1}`}
              </span>
              <span className="text-muted">
                {recommended === current
                  ? `Stay on ${current}`
                  : `${current} to ${recommended}`}
                {routed && `, easy requests to ${routed}`}:{" "}
                <span className="text-ink tabular-nums">
                  {formatUsd(result.currentCost)} to{" "}
                  {formatUsd(result.optimisedCost)}
                </span>{" "}
                a month
              </span>
            </li>
          );
        })}
      </ul>

      {report.committedSaving > 0 && (
        <p className="mt-6 max-w-[60ch] text-sm text-faint">
          Not included above: a Meterline commitment, assumed at 20% off list
          price, would save another {formatUsd(report.committedSaving)} a month.
        </p>
      )}
    </section>
  );
}
