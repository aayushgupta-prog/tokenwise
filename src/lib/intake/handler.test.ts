import { describe, expect, it, vi } from "vitest";
import { findModel } from "@/lib/catalogue";
import { MemoryLimitStore } from "@/lib/limits/memory";
import type { LimitStore } from "@/lib/limits/types";
import { IntakeGuard, dailyBudgetUsd } from "./guard";
import { createIntakeHandler, worstCaseCostUsd } from "./handler";
import type { ModelCall } from "./extract";

const model = findModel("gemini-3.5-flash-lite");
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
    new MemoryLimitStore(),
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

describe("dailyBudgetUsd", () => {
  it("defaults to $4.50 when unset or not a positive number", () => {
    for (const value of [undefined, "", "0", "-1", "lots"])
      expect(dailyBudgetUsd(value)).toBe(4.5);
  });

  it("can be lowered but never raised, which keeps 50 cents below the $5 ceiling", () => {
    expect(dailyBudgetUsd("2")).toBe(2);
    expect(dailyBudgetUsd("5")).toBe(4.5);
    expect(dailyBudgetUsd("100")).toBe(4.5);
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
      new MemoryLimitStore(),
    );
    const handle = createIntakeHandler({ ...options, guard: g, call });
    await handle("1.1.1.1", "a bot");
    const refused = await handle("1.1.1.1", "a bot");
    expect(refused).toMatchObject({ ok: false, reason: "rate-limited" });
    expect(refused.ok === false && refused.retryAfterSeconds).toBeGreaterThan(
      0,
    );
  });

  it("keeps the full worst case for calls that fail, so retrying cannot pass the budget", async () => {
    const worst = worstCaseCostUsd(model, "a bot", options.maxOutputTokens);
    // Room for exactly three worst-case calls.
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 2_000,
        perIpPerMinute: 100,
        perIpPerDay: 100,
        dailyBudgetUsd: worst * 3.5,
      },
      new MemoryLimitStore(),
    );
    let calls = 0;
    const failing: ModelCall = async () => {
      calls++;
      throw new Error("529 overloaded");
    };
    const handle = createIntakeHandler({ ...options, guard: g, call: failing });
    const replies = [];
    for (let i = 0; i < 10; i++)
      replies.push(await handle(`10.0.0.${i}`, "a bot"));
    expect(calls).toBe(3);
    expect(
      replies.slice(0, 3).every((r) => !r.ok && r.reason === "unavailable"),
    ).toBe(true);
    expect(
      replies.slice(3).every((r) => !r.ok && r.reason === "budget-spent"),
    ).toBe(true);
    expect(await g.spentToday()).toBeLessThanOrEqual(worst * 3.5);
  });

  it("never starts more calls than the budget allows when requests arrive together", async () => {
    const worst = worstCaseCostUsd(model, "a bot", options.maxOutputTokens);
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 2_000,
        perIpPerMinute: 100,
        perIpPerDay: 100,
        dailyBudgetUsd: worst * 4.5,
      },
      new MemoryLimitStore(),
    );
    let calls = 0;
    const slow: ModelCall = async () => {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { output: { lines: [line] }, usage };
    };
    const handle = createIntakeHandler({ ...options, guard: g, call: slow });
    await Promise.all(
      Array.from({ length: 30 }, (_, i) => handle(`10.0.1.${i}`, "a bot")),
    );
    expect(calls).toBe(4);
  });

  it("makes no call when the limits cannot be checked", async () => {
    let calls = 0;
    const call: ModelCall = async () => {
      calls++;
      return { output: { lines: [line] }, usage };
    };
    const down: LimitStore = {
      take: () => Promise.reject(new Error("Supabase answered 503")),
      reserveSpend: () => Promise.reject(new Error("down")),
      settleSpend: () => Promise.reject(new Error("down")),
      spent: () => Promise.reject(new Error("down")),
    };
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 2_000,
        perIpPerMinute: 5,
        perIpPerDay: 50,
        dailyBudgetUsd: 4.5,
      },
      down,
    );
    const handle = createIntakeHandler({ ...options, guard: g, call });
    expect(await handle("1.1.1.1", "a bot")).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(calls).toBe(0);
  });

  it("makes no call when the budget cannot be reserved", async () => {
    let calls = 0;
    const call: ModelCall = async () => {
      calls++;
      return { output: { lines: [line] }, usage };
    };
    const store = new MemoryLimitStore();
    store.reserveSpend = () =>
      Promise.reject(new Error("Supabase answered 500"));
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 2_000,
        perIpPerMinute: 5,
        perIpPerDay: 50,
        dailyBudgetUsd: 4.5,
      },
      store,
    );
    const handle = createIntakeHandler({ ...options, guard: g, call });
    expect((await handle("1.1.1.1", "a bot")).ok).toBe(false);
    expect(calls).toBe(0);
  });

  it("still answers when settling fails, leaving the worst case counted", async () => {
    const store = new MemoryLimitStore();
    store.settleSpend = () =>
      Promise.reject(new Error("Supabase answered 500"));
    const g = new IntakeGuard(
      {
        maxDescriptionLength: 2_000,
        perIpPerMinute: 5,
        perIpPerDay: 50,
        dailyBudgetUsd: 4.5,
      },
      store,
    );
    const call: ModelCall = async () => ({ output: { lines: [line] }, usage });
    const handle = createIntakeHandler({ ...options, guard: g, call });
    expect((await handle("1.1.1.1", "a bot")).ok).toBe(true);
    expect(await g.spentToday()).toBeCloseTo(
      worstCaseCostUsd(model, "a bot", options.maxOutputTokens),
      6,
    );
  });

  it("shares one budget between guards on the same store, as instances do", async () => {
    const store = new MemoryLimitStore();
    const limits = {
      maxDescriptionLength: 2_000,
      perIpPerMinute: 100,
      perIpPerDay: 100,
      dailyBudgetUsd:
        worstCaseCostUsd(model, "a bot", options.maxOutputTokens) * 1.5,
    };
    const hang: ModelCall = () => new Promise(() => {});
    const instanceA = createIntakeHandler({
      ...options,
      timeoutMs: 5,
      guard: new IntakeGuard(limits, store),
      call: hang,
    });
    const instanceB = createIntakeHandler({
      ...options,
      timeoutMs: 5,
      guard: new IntakeGuard(limits, store),
      call: hang,
    });
    expect((await instanceA("1.1.1.1", "a bot")).ok).toBe(false);
    expect(await instanceB("2.2.2.2", "a bot")).toEqual({
      ok: false,
      reason: "budget-spent",
    });
  });

  it("records a call that cost more than its reservation in full, reports it, and stops", async () => {
    const worst = worstCaseCostUsd(model, "a bot", options.maxOutputTokens);
    const g = guard(worst * 1.5);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const call: ModelCall = async () => ({
      output: { lines: [line] },
      usage: { inputTokens: 100_000, outputTokens: 4_000 },
    });
    const handle = createIntakeHandler({ ...options, guard: g, call });
    expect((await handle("1.1.1.1", "a bot")).ok).toBe(true);
    expect(await g.spentToday()).toBeCloseTo(
      (100_000 * model.standard.input + 4_000 * model.standard.output) / 1e6,
      6,
    );
    expect(logged).toHaveBeenCalledWith(
      expect.stringContaining("more than its reservation"),
    );
    logged.mockRestore();
    expect(await handle("2.2.2.2", "a bot")).toEqual({
      ok: false,
      reason: "budget-spent",
    });
  });
});
