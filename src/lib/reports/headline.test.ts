import { describe, expect, it } from "vitest";
import { optimiseWorkload } from "@/lib/engine/optimise";
import type { WorkloadLine } from "@/lib/engine/types";
import { reportHeadline } from "./headline";

function report(line: Partial<WorkloadLine>) {
  return optimiseWorkload([
    {
      modelId: "gpt-4o",
      task: "chat",
      quality: "good-enough",
      requestsPerMonth: 10_000,
      inputTokens: 1_000,
      outputTokens: 200,
      repeatedInputShare: 0,
      deferrableShare: 0,
      cachesToday: false,
      batchesToday: false,
      ...line,
    },
  ]);
}

describe("reportHeadline", () => {
  it("leads with the yearly saving when there is one worth having", () => {
    expect(reportHeadline(report({ requestsPerMonth: 1_000_000 }))).toMatch(
      /^\$[\d,]+ a year to save on an LLM bill$/,
    );
  });

  it("calls a bill close to the cheapest when almost nothing can go", () => {
    const efficient = report({ modelId: "gpt-6-luna", quality: "cheapest" });
    expect(efficient.monthlySaving).toBeLessThan(
      efficient.currentCost * 0.1 + 0.001,
    );
    expect(reportHeadline(efficient)).toContain("close to the cheapest");
  });

  it("does not call a small but wasteful bill close to the cheapest", () => {
    // $45 a month on GPT-4o: most of it can go, but that is under $50.
    const wasteful = report({});
    expect(wasteful.band).toBe("low");
    expect(wasteful.monthlySaving).toBeGreaterThan(wasteful.currentCost / 2);
    expect(reportHeadline(wasteful)).toBe(
      "Less than $50 a month to save on an LLM bill",
    );
  });
});
