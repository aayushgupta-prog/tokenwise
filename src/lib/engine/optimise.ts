import { MODELS, findModel, tierFor } from "@/lib/catalogue";
import type { Model, Tier } from "@/lib/catalogue";
import {
  COMMITTED_DISCOUNT,
  EASY_SHARE,
  HIGH_SAVING,
  LOW_SAVING,
  MIN_SWITCH_GAIN,
  REQUIRED_TIER,
  SAME_PROVIDER_MARGIN,
} from "./assumptions";
import { monthlyCost } from "./cost";
import {
  LEVERS,
  type Catalogue,
  type Lever,
  type LineResult,
  type ModelOption,
  type Practice,
  type SavingBand,
  type WorkloadLine,
  type WorkloadReport,
} from "./types";

const REAL_CATALOGUE: Catalogue = { models: MODELS, tierFor };

const TIER_RANK: Record<Tier, number> = { basic: 0, strong: 1, frontier: 2 };

/** One way to run a line, with the bill after each lever in turn. */
interface Plan {
  model: Model;
  routedTo: Model | null;
  savings: Record<Lever, number>;
  cost: number;
}

function assertLine(line: WorkloadLine): void {
  const counts = ["requestsPerMonth", "inputTokens", "outputTokens"] as const;
  const shares = ["repeatedInputShare", "deferrableShare"] as const;
  for (const field of counts) {
    if (!Number.isFinite(line[field]) || line[field] < 0) {
      throw new RangeError(`${field} must be zero or more, got ${line[field]}`);
    }
  }
  for (const field of shares) {
    if (!(line[field] >= 0 && line[field] <= 1)) {
      throw new RangeError(
        `${field} must be between 0 and 1, got ${line[field]}`,
      );
    }
  }
}

/** Bill for a line, split between its main model and a router's small model. */
function splitCost(
  model: Model,
  routedTo: Model | null,
  line: WorkloadLine,
  practice: Practice,
): number {
  if (routedTo === null) return monthlyCost(model, line, practice);
  const easy = line.requestsPerMonth * EASY_SHARE[line.task];
  const hard = line.requestsPerMonth - easy;
  return (
    monthlyCost(model, { ...line, requestsPerMonth: hard }, practice) +
    monthlyCost(routedTo, { ...line, requestsPerMonth: easy }, practice)
  );
}

/**
 * Applies the levers in order. Each one starts from the bill the last one left,
 * so the savings can only ever add up to the total change.
 */
function buildPlan(
  current: Model,
  model: Model,
  routedTo: Model | null,
  line: WorkloadLine,
): Plan {
  const practice = { cached: line.cachesToday, batched: line.batchesToday };
  const savings = { downgrade: 0, routing: 0, caching: 0, batch: 0 };

  const before = monthlyCost(current, line, practice);
  const onModel = monthlyCost(model, line, practice);
  savings.downgrade = before - onModel;
  let cost = splitCost(model, routedTo, line, practice);
  savings.routing = onModel - cost;

  for (const [lever, discount] of [
    ["caching", "cached"],
    ["batch", "batched"],
  ] as const) {
    if (practice[discount]) continue;
    const discounted = splitCost(model, routedTo, line, {
      ...practice,
      [discount]: true,
    });
    if (discounted < cost) {
      savings[lever] = cost - discounted;
      cost = discounted;
      practice[discount] = true;
    }
  }
  return { model, routedTo, savings, cost };
}

const byCost = (a: { cost: number }, b: { cost: number }) => a.cost - b.cost;

/** The cheapest plan, or a near-equal one that needs no new provider. */
function pickPlan(plans: Plan[], current: Model): Plan | undefined {
  const [cheapest, ...rest] = plans.toSorted(byCost);
  if (cheapest === undefined) return undefined;
  const keepsProvider = ({ model, routedTo }: Plan) =>
    (routedTo ?? model).provider === current.provider;
  return (
    [cheapest, ...rest].find(
      (plan) =>
        keepsProvider(plan) &&
        plan.cost <= cheapest.cost * (1 + SAME_PROVIDER_MARGIN),
    ) ?? cheapest
  );
}

export function optimiseLine(
  line: WorkloadLine,
  catalogue: Catalogue = REAL_CATALOGUE,
): LineResult {
  assertLine(line);
  const current = findModel(line.modelId, catalogue.models);
  const required = TIER_RANK[REQUIRED_TIER[line.quality]];
  const tokensPerRequest = line.inputTokens + line.outputTokens;

  const modelsAtOrAbove = (rank: number) =>
    catalogue.models.filter((model) => {
      const tier = catalogue.tierFor(model.id, line.task);
      return (
        model.role !== "legacy" &&
        model.contextWindow >= tokensPerRequest &&
        tier !== null &&
        TIER_RANK[tier] >= rank
      );
    });

  const stay = buildPlan(current, current, null, line);
  const switches = modelsAtOrAbove(required).map((model) =>
    buildPlan(current, model, null, line),
  );
  const routes = modelsAtOrAbove(Math.max(required - 1, 0))
    .filter((model) => model !== current)
    .map((model) => buildPlan(current, current, model, line));

  const worthwhile = (plan: Plan) =>
    plan.savings.downgrade >= 0 &&
    plan.savings.routing >= 0 &&
    plan.cost < stay.cost * (1 - MIN_SWITCH_GAIN);

  const mustStay = line.quality === "must-stay-frontier";
  const changes = mustStay ? switches : [...switches, ...routes];
  const best = pickPlan(changes.filter(worthwhile), current) ?? stay;

  const bestRoute =
    mustStay && best === stay
      ? pickPlan(routes.filter(worthwhile), current)
      : undefined;

  const options: ModelOption[] = switches
    .toSorted(byCost)
    .slice(0, 3)
    .map(({ model, cost }) => ({
      modelId: model.id,
      tier: catalogue.tierFor(model.id, line.task)!,
      monthlyCost: cost,
    }));

  return {
    currentCost: monthlyCost(current, line, {
      cached: line.cachesToday,
      batched: line.batchesToday,
    }),
    optimisedCost: best.cost,
    recommendedModelId: best.model.id,
    routedModelId: best.routedTo?.id ?? null,
    steps: LEVERS.map((lever) => ({ lever, saving: best.savings[lever] })),
    options,
    committedSaving: best.cost * COMMITTED_DISCOUNT,
    optionalRouting: bestRoute
      ? { modelId: bestRoute.routedTo!.id, saving: stay.cost - bestRoute.cost }
      : null,
  };
}

function bandFor(monthlySaving: number): SavingBand {
  if (monthlySaving > HIGH_SAVING) return "high";
  return monthlySaving < LOW_SAVING ? "low" : "moderate";
}

export function optimiseWorkload(
  lines: readonly WorkloadLine[],
  catalogue: Catalogue = REAL_CATALOGUE,
): WorkloadReport {
  if (lines.length === 0) {
    throw new RangeError("A workload needs at least one line");
  }
  const results = lines.map((line) => optimiseLine(line, catalogue));
  const total = (pick: (result: LineResult) => number) =>
    results.reduce((sum, result) => sum + pick(result), 0);

  const currentCost = total((result) => result.currentCost);
  const optimisedCost = total((result) => result.optimisedCost);
  const monthlySaving = currentCost - optimisedCost;
  const savingOf = (lever: Lever) =>
    total(({ steps }) => steps.find((step) => step.lever === lever)!.saving);

  return {
    lines: results,
    currentCost,
    optimisedCost,
    monthlySaving,
    annualSaving: monthlySaving * 12,
    committedSaving: total((result) => result.committedSaving),
    savingByLever: {
      downgrade: savingOf("downgrade"),
      routing: savingOf("routing"),
      caching: savingOf("caching"),
      batch: savingOf("batch"),
    },
    band: bandFor(monthlySaving),
  };
}
