import { ArrowRight } from "lucide-react";
import { findModel } from "@/lib/catalogue";
import type { LineResult } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format/money";
import { explainLine, optionTradeOff } from "@/lib/report/explain";
import type { DraftLine } from "@/lib/workload/draft";

const nameOf = (modelId: string) => findModel(modelId).name;

const tierName = { basic: "Basic", strong: "Strong", frontier: "Frontier" };

interface LineResultCardProps {
  line: DraftLine;
  result: LineResult;
  position: number;
}

/** One workload line: what changes, why, and the models it was chosen over. */
export function LineResultCard({
  line,
  result,
  position,
}: LineResultCardProps) {
  const title = line.label.trim() || `Line ${position}`;
  const current = nameOf(line.modelId);
  const recommended = nameOf(result.recommendedModelId);
  const saving = result.currentCost - result.optimisedCost;
  const headingId = `result-line-${line.id}`;

  return (
    <article aria-labelledby={headingId} className="sheet p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <p className="annotation">Line {position}</p>
          <h4 id={headingId} className="mt-2 font-display text-2xl text-ink">
            {title}
          </h4>
        </div>
        <p className="inline-flex flex-wrap items-center gap-2 text-[0.9375rem]">
          <span className="rounded-control border border-line-strong px-2.5 py-1 text-muted">
            {current}
          </span>
          {recommended !== current && (
            <>
              <ArrowRight aria-hidden="true" className="size-4 text-faint" />
              <span className="sr-only">to</span>
              <span className="rounded-control border border-mint/40 bg-mint/[0.08] px-2.5 py-1 text-ink">
                {recommended}
              </span>
            </>
          )}
        </p>
      </div>

      <p className="mt-4 max-w-[70ch] text-muted">
        {explainLine(line, result, nameOf)}
      </p>

      <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
        {[
          ["Today", formatUsd(result.currentCost), "text-ink"],
          ["After", formatUsd(result.optimisedCost), "text-ink"],
          [
            "Saving",
            formatUsd(saving),
            saving > 0 ? "text-mint" : "text-muted",
          ],
        ].map(([label, value, tone]) => (
          <div key={label}>
            <dt className="text-label text-faint">{label}, per month</dt>
            <dd
              data-figure
              className={`mt-1 font-display text-xl sm:text-2xl ${tone}`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {result.options.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left text-[0.9375rem]">
            <caption className="mb-2 text-left text-label text-faint">
              Top{" "}
              {result.options.length === 1
                ? "model"
                : `${result.options.length} models`}{" "}
              that meet your bar, with every discount that fits
            </caption>
            <thead className="text-label text-faint">
              <tr>
                <th scope="col" className="py-2 font-medium">
                  Model
                </th>
                <th scope="col" className="py-2 font-medium">
                  Tier
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Per month
                </th>
                <th scope="col" className="py-2 pl-4 font-medium">
                  Trade-off
                </th>
              </tr>
            </thead>
            <tbody>
              {result.options.map((option) => {
                const picked = option.modelId === result.recommendedModelId;
                return (
                  <tr key={option.modelId} className="border-t border-line">
                    <th
                      scope="row"
                      className={`py-2.5 font-medium ${picked ? "text-ink" : "text-muted"}`}
                    >
                      {nameOf(option.modelId)}
                    </th>
                    <td className="py-2.5 text-muted">
                      {tierName[option.tier]}
                    </td>
                    <td data-figure className="py-2.5 text-right text-ink">
                      {formatUsd(option.monthlyCost)}
                    </td>
                    <td
                      className={`py-2.5 pl-4 ${picked ? "text-mint" : "text-muted"}`}
                    >
                      {optionTradeOff(option, result)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {result.optionalRouting && (
        <p className="mt-5 border-t border-line pt-4 text-sm text-faint">
          Not counted, because you need frontier quality: sending easy requests
          to {nameOf(result.optionalRouting.modelId)} would save another{" "}
          {formatUsd(result.optionalRouting.saving)} a month.
        </p>
      )}
    </article>
  );
}
