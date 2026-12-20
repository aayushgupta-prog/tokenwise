import { TASKS } from "@/lib/catalogue";
import type { TaskId } from "@/lib/catalogue";
import type {
  Lever,
  LineResult,
  ModelOption,
  WorkloadLine,
  WorkloadReport,
} from "@/lib/engine/types";
import { MIN_SWITCH_GAIN } from "@/lib/engine/assumptions";
import { LEVERS } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format/money";

/*
 * Words for the results page. Every figure comes from the engine; this file
 * only puts its decisions into sentences and arranges them for the chart.
 */

export const LEVER_NAMES: Record<Lever, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch pricing",
};

/** "Classification and extraction" reads "classification and extraction"; "RAG" keeps its capitals. */
function taskPhrase(task: TaskId): string {
  const name = TASKS.find((entry) => entry.id === task)?.name ?? task;
  const keepCase = name.length > 1 && name[1] === name[1].toUpperCase();
  return keepCase ? name : name[0].toLowerCase() + name.slice(1);
}

function joinClauses(clauses: string[]): string {
  if (clauses.length <= 2) return clauses.join(" and ");
  return `${clauses.slice(0, -1).join(", ")}, and ${clauses.at(-1)}`;
}

/** The engine's recommendation for one line, as one sentence. */
export function explainLine(
  line: Pick<WorkloadLine, "task">,
  result: LineResult,
  nameOf: (modelId: string) => string,
): string {
  const saves = (lever: Lever) =>
    result.steps.some((step) => step.lever === lever && step.saving > 0);
  const clauses: string[] = [];

  if (saves("downgrade")) {
    const tier = result.options.find(
      (option) => option.modelId === result.recommendedModelId,
    )?.tier;
    const rating = tier ? `, rated ${tier} for ${taskPhrase(line.task)},` : "";
    clauses.push(
      `move to ${nameOf(result.recommendedModelId)}${rating} which meets your bar`,
    );
  }
  if (saves("routing") && result.routedModelId) {
    clauses.push(`send the easy requests to ${nameOf(result.routedModelId)}`);
  }
  if (saves("caching")) clauses.push("cache the repeated part of the prompt");
  if (saves("batch")) {
    clauses.push("send requests that can wait through the batch API");
  }

  const stay = `Stay on ${nameOf(result.recommendedModelId)}`;
  if (clauses.length === 0) {
    return `${stay}: none of the four changes saves money here without going below the quality you need.`;
  }
  if (!saves("downgrade")) return `${stay} and ${joinClauses(clauses)}.`;

  // The first clause already ends its own aside, so it joins with a comma.
  const [first, ...rest] = clauses;
  const sentence =
    rest.length === 0
      ? first
      : rest.length === 1
        ? `${first}, ${rest[0]}`
        : `${first}, ${rest.slice(0, -1).join(", ")}, and ${rest.at(-1)}`;
  return `${sentence[0].toUpperCase()}${sentence.slice(1)}.`;
}

/** How one of the top three models compares with the engine's pick. */
export function optionTradeOff(
  option: ModelOption,
  result: LineResult,
): string {
  if (option.modelId === result.recommendedModelId) return "Our pick";
  const pick = result.options.find(
    (other) => other.modelId === result.recommendedModelId,
  );
  const reference = pick?.monthlyCost ?? result.optimisedCost;
  const difference = option.monthlyCost - reference;
  if (Math.abs(difference) < 0.005) return "Same price as our pick";
  return difference > 0
    ? `${formatUsd(difference)} more a month`
    : `${formatUsd(-difference)} less a month, but not worth a switch`;
}

/** Monthly saving as a share of today's bill, 0 to 1. */
export function savingShare(report: WorkloadReport): number {
  return report.currentCost > 0 ? report.monthlySaving / report.currentCost : 0;
}

/**
 * Whether the setup is close to the cheapest that meets its needs. A small bill
 * can be wasteful and still save under $50, so the "low" band alone is not enough.
 */
export function isEfficient(report: WorkloadReport): boolean {
  return report.band === "low" && savingShare(report) < MIN_SWITCH_GAIN;
}

export interface LeverRow {
  lever: Lever;
  name: string;
  saving: number;
  /** The monthly bill before and after this lever, in the engine's order. */
  from: number;
  to: number;
}

/** Steps from today's bill to the optimised one, for the waterfall chart. */
export function leverRows(report: WorkloadReport): LeverRow[] {
  let running = report.currentCost;
  return LEVERS.map((lever) => {
    const saving = report.savingByLever[lever];
    const row = {
      lever,
      name: LEVER_NAMES[lever],
      saving,
      from: running,
      to: running - saving,
    };
    running -= saving;
    return row;
  });
}
