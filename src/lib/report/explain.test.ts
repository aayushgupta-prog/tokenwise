import { describe, expect, it } from "vitest";
import { LINE } from "@/lib/engine/fixtures";
import type { LineResult, WorkloadReport } from "@/lib/engine/types";
import { explainLine, leverRows, optionTradeOff, savingShare } from "./explain";

const nameOf = (id: string) => `Model ${id}`;

function result(overrides: Partial<LineResult> = {}): LineResult {
  return {
    currentCost: 30_000,
    optimisedCost: 30_000,
    recommendedModelId: "big",
    routedModelId: null,
    steps: [
      { lever: "downgrade", saving: 0 },
      { lever: "routing", saving: 0 },
      { lever: "caching", saving: 0 },
      { lever: "batch", saving: 0 },
    ],
    options: [],
    committedSaving: 6_000,
    optionalRouting: null,
    ...overrides,
  };
}

function withSavings(savings: Partial<Record<string, number>>) {
  return result().steps.map((step) => ({
    ...step,
    saving: savings[step.lever] ?? 0,
  }));
}

describe("explainLine", () => {
  it("names the cheaper model, its tier and the task", () => {
    const sentence = explainLine(
      LINE,
      result({
        recommendedModelId: "medium",
        steps: withSavings({ downgrade: 18_000 }),
        options: [{ modelId: "medium", tier: "strong", monthlyCost: 12_000 }],
      }),
      nameOf,
    );
    expect(sentence).toBe(
      "Move to Model medium, rated strong for chat, which meets your bar.",
    );
  });

  it("joins every lever that saves money into one sentence, in order", () => {
    const sentence = explainLine(
      { ...LINE, task: "classification" },
      result({
        recommendedModelId: "medium",
        routedModelId: "small",
        steps: withSavings({
          downgrade: 10,
          routing: 5,
          caching: 3,
          batch: 2,
        }),
        options: [{ modelId: "medium", tier: "strong", monthlyCost: 1 }],
      }),
      nameOf,
    );
    expect(sentence).toBe(
      "Move to Model medium, rated strong for classification and extraction, which meets your bar, send the easy requests to Model small, cache the repeated part of the prompt, and send requests that can wait through the batch API.",
    );
  });

  it("keeps the model when only discounts help", () => {
    const sentence = explainLine(
      LINE,
      result({ steps: withSavings({ caching: 900 }) }),
      nameOf,
    );
    expect(sentence).toBe(
      "Stay on Model big and cache the repeated part of the prompt.",
    );
  });

  it("says plainly when nothing helps", () => {
    expect(explainLine(LINE, result(), nameOf)).toBe(
      "Stay on Model big: none of the four changes saves money here without going below the quality you need.",
    );
  });
});

describe("optionTradeOff", () => {
  const line = result({
    recommendedModelId: "medium",
    optimisedCost: 100,
    options: [
      { modelId: "small", tier: "strong", monthlyCost: 90 },
      { modelId: "medium", tier: "strong", monthlyCost: 100 },
      { modelId: "big", tier: "frontier", monthlyCost: 250.5 },
    ],
  });

  it("marks the recommended model", () => {
    expect(optionTradeOff(line.options[1], line)).toBe("Our pick");
  });

  it("gives the monthly difference from the pick, either way", () => {
    expect(optionTradeOff(line.options[2], line)).toBe("$151 more a month");
    expect(optionTradeOff(line.options[0], line)).toBe(
      "$10.00 less a month, but not worth a switch",
    );
  });
});

describe("savingShare", () => {
  it("is the monthly saving as a share of today's bill", () => {
    expect(
      savingShare({ currentCost: 400, monthlySaving: 100 } as WorkloadReport),
    ).toBe(0.25);
  });

  it("is zero when there is no bill", () => {
    expect(
      savingShare({ currentCost: 0, monthlySaving: 0 } as WorkloadReport),
    ).toBe(0);
  });
});

describe("leverRows", () => {
  it("walks from today's bill down to the optimised one, lever by lever", () => {
    const rows = leverRows({
      currentCost: 100,
      optimisedCost: 40,
      savingByLever: { downgrade: 30, routing: 0, caching: 20, batch: 10 },
    } as WorkloadReport);
    expect(rows).toEqual([
      {
        lever: "downgrade",
        name: "Cheaper model",
        saving: 30,
        from: 100,
        to: 70,
      },
      { lever: "routing", name: "Routing", saving: 0, from: 70, to: 70 },
      {
        lever: "caching",
        name: "Prompt caching",
        saving: 20,
        from: 70,
        to: 50,
      },
      { lever: "batch", name: "Batch pricing", saving: 10, from: 50, to: 40 },
    ]);
  });
});
