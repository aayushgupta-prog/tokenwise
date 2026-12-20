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

  it("follows the engine: frontier-only lines get no routing saving", () => {
    for (const line of exampleLines) {
      if (line.need !== "Must stay frontier") continue;
      expect(line.savings.Routing ?? 0).toBe(0);
      expect(
        line.options.every((option) => option.quality === "Frontier"),
      ).toBe(true);
    }
  });
});
