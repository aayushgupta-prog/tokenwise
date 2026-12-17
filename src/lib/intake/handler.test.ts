import { describe, expect, it } from "vitest";
import { findModel } from "@/lib/catalogue";
import { IntakeGuard, MemoryGuardStore } from "./guard";
import { createIntakeHandler, worstCaseCostUsd } from "./handler";
import type { ModelCall } from "./extract";

const model = findModel("claude-opus-5-5");
const line = {
  label: "Support bot",
  modelId: "gpt-5.5",
  task: "chat",
  quality: "good-enough",
  requestsPerMonth: 40_000,
  inputTokens: 3_000,
  outputTokens: 400,
  repeatedInputPercent: 70,
  deferrablePercent: 0,
  cachesToday: true,
  batchesToday: false,
  stated: ["modelId"],
};
const usage = { inputTokens: 2_000, outputTokens: 500 };
const realCost =
  (2_000 * model.standard.input + 500 * model.standard.output) / 1e6;

function guard(budget = 4.5) {
  return new IntakeGuard(
    {
      maxDescriptionLength: 2_000,
      perIpPerMinute: 5,
      perIpPerDay: 50,
      dailyBudgetUsd: budget,
    },
    new MemoryGuardStore(),
  );
}

const options = { model, maxOutputTokens: 4_000, timeoutMs: 1_000 };

describe("worstCaseCostUsd", () => {
  it("prices every byte of input as a token and the full output allowance", () => {
    const cost = worstCaseCostUsd(model, "é".repeat(10), 4_000);
    expect(cost).toBeGreaterThan(
      (20 * model.standard.input + 4_000 * model.standard.output) / 1e6,
    );
  });
});

describe("intake handler", () => {
  it("is off without a configured model call", async () => {
    const handle = createIntakeHandler({
      ...options,
      guard: guard(),
      call: null,
    });
    expect(await handle("1.1.1.1", "a bot")).toEqual({
      ok: false,
      reason: "off",
    });
  });

  it("returns lines and records what the call really cost", async () => {
    const g = guard();
    const call: ModelCall = async () => ({ output: { lines: [line] }, usage });
    const handle = createIntakeHandler({ ...options, guard: g, call });
    const response = await handle("1.1.1.1", "a support bot");
    expect(response.ok).toBe(true);
    expect(await g.spentToday()).toBeCloseTo(realCost, 6);
  });

  it("keeps the whole reservation when the real cost is unknown", async () => {
    const g = guard();
    const call: ModelCall = () => new Promise(() => {});
    const handle = createIntakeHandler({
      ...options,
      timeoutMs: 10,
      guard: g,
      call,
    });
    expect(await handle("1.1.1.1", "a bot")).toEqual({
      ok: false,
      reason: "timeout",
    });
    expect(await g.spentToday()).toBeCloseTo(
      worstCaseCostUsd(model, "a bot", options.maxOutputTokens),
      6,
    );
  });

  it("does not call the model once the budget is spent", async () => {
    let calls = 0;
    const call: ModelCall = async () => {
      calls++;
      return { output: { lines: [line] }, usage };
    };
    const handle = createIntakeHandler({
      ...options,
      guard: guard(0.0001),
      call,
    });
    expect(await handle("1.1.1.1", "a bot")).toEqual({
      ok: false,
      reason: "budget-spent",
    });
    expect(calls).toBe(0);
  });

  it("passes on how long a rate-limited visitor should wait", async () => {
    const call: ModelCall = async () => ({ output: { lines: [line] }, usage });
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 100,
        perIpPerMinute: 1,
        perIpPerDay: 10,
        dailyBudgetUsd: 4,
      },
      new MemoryGuardStore(),
    );
    const handle = createIntakeHandler({ ...options, guard: g, call });
    await handle("1.1.1.1", "a bot");
    const refused = await handle("1.1.1.1", "a bot");
    expect(refused).toMatchObject({ ok: false, reason: "rate-limited" });
    expect(refused.ok === false && refused.retryAfterSeconds).toBeGreaterThan(
      0,
    );
  });
});
