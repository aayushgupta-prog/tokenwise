import { describe, expect, it } from "vitest";
import { exampleLines, lineSavings, summarise } from "./report-example";

describe("report preview", () => {
  const summary = summarise(exampleLines);

  it("adds up: today minus every saving is the optimised bill", () => {
    const saved = summary.steps
      .filter((step) => step.kind === "saving")
      .reduce((total, step) => total + step.amount, 0);
    expect(summary.current - saved).toBe(summary.optimised);
    expect(summary.annualSavings).toBe(saved * 12);
  });

  it("gives every line exactly one picked option", () => {
    for (const line of exampleLines) {
      expect(line.options.filter((option) => option.picked)).toHaveLength(1);
      expect(lineSavings(line)).toBeLessThan(line.currentCost);
    }
  });
});
