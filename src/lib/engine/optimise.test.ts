import { describe, expect, it } from "vitest";
import { MODELS, TASKS } from "@/lib/catalogue";
import { monthlyCost } from "./cost";
import { BIG, CATALOGUE, LINE, MEDIUM, SMALL, catalogue } from "./fixtures";
import { optimiseLine, optimiseWorkload } from "./optimise";
import type { Lever, LineResult, Quality, WorkloadLine } from "./types";

const saving = (result: LineResult, lever: Lever) =>
  result.steps.find((step) => step.lever === lever)!.saving;

const totalSaving = (result: LineResult) =>
  result.steps.reduce((sum, step) => sum + step.saving, 0);

describe("model downgrade", () => {
  it.each([
    ["must-stay-frontier", "big"],
    ["good-enough", "medium"],
    ["cheapest", "small"],
  ] as [Quality, string][])("%s leads to %s", (quality, modelId) => {
    const result = optimiseLine({ ...LINE, quality }, CATALOGUE);
    expect(result.recommendedModelId).toBe(modelId);
  });

  it("reports the difference between the two bills", () => {
    // medium: 2,000 x $4 + 200 x $20 = $12,000, against $30,000
    const result = optimiseLine(LINE, CATALOGUE);
    expect(result.currentCost).toBeCloseTo(30_000);
    expect(result.optimisedCost).toBeCloseTo(12_000);
    expect(saving(result, "downgrade")).toBeCloseTo(18_000);
  });

  it("never recommends a model with no evidence for the task", () => {
    const models = catalogue([
      [BIG, "frontier"],
      [SMALL, null],
    ]);
    const result = optimiseLine({ ...LINE, quality: "cheapest" }, models);
    expect(result.recommendedModelId).toBe("big");
  });

  it("never recommends a legacy model", () => {
    const models = catalogue([
      [BIG, "frontier"],
      [{ ...MEDIUM, role: "legacy" }, "strong"],
    ]);
    expect(optimiseLine(LINE, models).recommendedModelId).toBe("big");
  });

  it("never recommends a model the request does not fit into", () => {
    const models = catalogue([
      [BIG, "frontier"],
      [{ ...MEDIUM, contextWindow: 2_100 }, "strong"],
    ]);
    expect(optimiseLine(LINE, models).recommendedModelId).toBe("big");
  });

  it.each([
    ["stays with the provider when its model costs within 5%", 4.1, "same"],
    ["changes provider when that saves more than 5%", 5, "other"],
  ])("%s", (_, sameProviderInput, expected) => {
    const other = { ...MEDIUM, id: "other", provider: "google" } as const;
    const same = {
      ...MEDIUM,
      id: "same",
      standard: { ...MEDIUM.standard, input: sameProviderInput },
    };
    const models = catalogue([
      [BIG, "frontier"],
      [other, "strong"],
      [same, "strong"],
    ]);
    expect(optimiseLine(LINE, models).recommendedModelId).toBe(expected);
  });

  it("does not suggest a migration for a saving under 10%", () => {
    const almost = { ...BIG, id: "almost", standard: { ...BIG.standard } };
    almost.standard.input = 9.5;
    const models = catalogue([
      [BIG, "frontier"],
      [almost, "frontier"],
    ]);
    expect(optimiseLine(LINE, models).recommendedModelId).toBe("big");
  });
});

describe("lever interaction", () => {
  const everyLever: WorkloadLine = {
    ...LINE,
    repeatedInputShare: 0.8,
    deferrableShare: 0.5,
  };

  it("does not double-count: savings sum to the change in the bill", () => {
    const result = optimiseLine(everyLever, CATALOGUE);
    expect(saving(result, "downgrade")).toBeGreaterThan(0);
    expect(saving(result, "caching")).toBeGreaterThan(0);
    expect(saving(result, "batch")).toBeGreaterThan(0);
    expect(totalSaving(result)).toBeCloseTo(
      result.currentCost - result.optimisedCost,
    );
  });

  it("values caching at the recommended model's prices, not the replaced one's", () => {
    const result = optimiseLine(everyLever, CATALOGUE);
    const cachingOn = (model: typeof BIG) =>
      monthlyCost(model, everyLever, { cached: false, batched: false }) -
      monthlyCost(model, everyLever, { cached: true, batched: false });
    expect(saving(result, "caching")).toBeCloseTo(cachingOn(MEDIUM));
    expect(saving(result, "caching")).toBeLessThan(cachingOn(BIG));
  });

  it("claims less than the sum of each lever measured alone", () => {
    const alone = (line: Partial<WorkloadLine>) =>
      totalSaving(optimiseLine({ ...LINE, ...line }, CATALOGUE));
    const summed =
      alone({}) +
      alone({ quality: "must-stay-frontier", repeatedInputShare: 0.8 }) +
      alone({ quality: "must-stay-frontier", deferrableShare: 0.5 });
    expect(totalSaving(optimiseLine(everyLever, CATALOGUE))).toBeLessThan(
      summed,
    );
  });

  it("applies levers in the documented order", () => {
    const { steps } = optimiseLine(everyLever, CATALOGUE);
    expect(steps.map((step) => step.lever)).toEqual([
      "downgrade",
      "routing",
      "caching",
      "batch",
    ]);
  });

  it("does not credit a discount the user already has", () => {
    const line = { ...everyLever, cachesToday: true, batchesToday: true };
    const result = optimiseLine(line, CATALOGUE);
    expect(saving(result, "caching")).toBe(0);
    expect(saving(result, "batch")).toBe(0);
    expect(result.currentCost).toBeLessThan(
      optimiseLine(everyLever, CATALOGUE).currentCost,
    );
  });

  it("does not recommend caching when write charges would cost more", () => {
    const writes = {
      ...BIG,
      cacheLifetimeMinutes: 5,
      standard: { ...BIG.standard, cacheWrite: 12.5 },
    };
    const quiet = { ...LINE, requestsPerMonth: 1_000, repeatedInputShare: 0.8 };
    const result = optimiseLine(quiet, catalogue([[writes, "frontier"]]));
    expect(saving(result, "caching")).toBe(0);
    expect(result.optimisedCost).toBe(result.currentCost);
  });
});

describe("routing", () => {
  const onlySmallIsCheaper = catalogue([
    [BIG, "strong"],
    [SMALL, "basic"],
  ]);

  it("sends the assumed easy share to a small model when the line stays put", () => {
    // Chat: 30% of requests move from $30,000 to $3,000 per million
    const result = optimiseLine(LINE, onlySmallIsCheaper);
    expect(result.recommendedModelId).toBe("big");
    expect(result.routedModelId).toBe("small");
    expect(saving(result, "routing")).toBeCloseTo(0.3 * 27_000);
  });

  it("is never combined with a downgrade", () => {
    const result = optimiseLine(LINE, CATALOGUE);
    expect(saving(result, "downgrade")).toBeGreaterThan(0);
    expect(saving(result, "routing")).toBe(0);
    expect(result.routedModelId).toBeNull();
  });

  it("is offered but not counted when the user must stay on frontier", () => {
    const line = { ...LINE, quality: "must-stay-frontier" } as const;
    const result = optimiseLine(line, CATALOGUE);
    expect(saving(result, "routing")).toBe(0);
    // 30% moves to medium: 0.3 x ($30,000 - $12,000)
    expect(result.optionalRouting?.modelId).toBe("medium");
    expect(result.optionalRouting?.saving).toBeCloseTo(5_400);
  });
});

describe("committed capacity", () => {
  it("takes 20% off what is left and stays out of the optimised bill", () => {
    const result = optimiseLine(LINE, CATALOGUE);
    expect(result.committedSaving).toBeCloseTo(0.2 * 12_000);
    expect(result.optimisedCost).toBeCloseTo(12_000);
  });
});

describe("model options", () => {
  it("lists up to three models that meet the requirement, cheapest first", () => {
    const { options } = optimiseLine(
      { ...LINE, quality: "cheapest" },
      CATALOGUE,
    );
    expect(options.map((option) => option.modelId)).toEqual([
      "small",
      "medium",
      "big",
    ]);
    expect(options[0]!.monthlyCost).toBeCloseTo(3_000);
  });
});

describe("optimiseWorkload", () => {
  it("adds up lines and levers, and multiplies by twelve for the year", () => {
    const report = optimiseWorkload([LINE, LINE], CATALOGUE);
    expect(report.currentCost).toBeCloseTo(60_000);
    expect(report.optimisedCost).toBeCloseTo(24_000);
    expect(report.monthlySaving).toBeCloseTo(36_000);
    expect(report.annualSaving).toBeCloseTo(432_000);
    expect(report.savingByLever.downgrade).toBeCloseTo(36_000);
  });

  it.each([
    [1_000_000, "high"],
    [50_000, "moderate"],
    [2_000, "low"],
  ])("labels savings at %i requests a month as %s", (requests, band) => {
    const line = { ...LINE, requestsPerMonth: requests };
    expect(optimiseWorkload([line], CATALOGUE).band).toBe(band);
  });

  it("finds nothing to save on an efficient setup", () => {
    const line = { ...LINE, modelId: "small", quality: "cheapest" } as const;
    const report = optimiseWorkload([line], CATALOGUE);
    expect(report.monthlySaving).toBe(0);
    expect(report.band).toBe("low");
  });

  it("rejects an empty workload", () => {
    expect(() => optimiseWorkload([], CATALOGUE)).toThrow(RangeError);
  });

  it.each([
    ["requestsPerMonth", -1],
    ["inputTokens", Number.NaN],
    ["outputTokens", Number.POSITIVE_INFINITY],
    ["repeatedInputShare", 1.2],
    ["deferrableShare", -0.1],
  ])("rejects %s of %s by name", (field, value) => {
    expect(() => optimiseLine({ ...LINE, [field]: value }, CATALOGUE)).toThrow(
      field,
    );
  });
});

describe("with the real catalogue", () => {
  const qualities: Quality[] = [
    "must-stay-frontier",
    "good-enough",
    "cheapest",
  ];
  const lines = MODELS.flatMap((model) =>
    TASKS.flatMap((task) =>
      qualities.map((quality) => ({
        ...LINE,
        modelId: model.id,
        task: task.id,
        quality,
        requestsPerMonth: 60_000,
        inputTokens: 6_000,
        repeatedInputShare: 0.75,
        deferrableShare: 0.3,
      })),
    ),
  );

  it("never raises a bill, and always sums exactly, for every model and task", () => {
    for (const line of lines) {
      const result = optimiseLine(line);
      for (const step of result.steps) {
        expect(step.saving).toBeGreaterThanOrEqual(0);
      }
      expect(totalSaving(result)).toBeCloseTo(
        result.currentCost - result.optimisedCost,
      );
    }
  });
});
