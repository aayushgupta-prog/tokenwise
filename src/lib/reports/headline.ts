import { formatUsd } from "@/lib/format/money";
import type { WorkloadReport } from "@/lib/engine/types";

/** The one line a shared report leads with, on the page and in its previews. */
export function reportHeadline(report: WorkloadReport): string {
  return report.band === "low"
    ? "An LLM bill that is already close to the cheapest"
    : `${formatUsd(report.annualSaving)} a year to save on an LLM bill`;
}

export function reportSummary(report: WorkloadReport): string {
  return `From ${formatUsd(report.currentCost)} to ${formatUsd(report.optimisedCost)} a month, worked out line by line from each provider's published prices.`;
}
