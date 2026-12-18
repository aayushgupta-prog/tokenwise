import { describe, expect, it } from "vitest";
import { MemoryLimitStore } from "@/lib/limits/memory";
import { IntakeGuard, type GuardLimits } from "./guard";

const limits: GuardLimits = {
  maxDescriptionLength: 100,
  perIpPerMinute: 2,
  perIpPerDay: 5,
  dailyBudgetUsd: 1,
};

function setup(start = Date.UTC(2026, 11, 17, 12)) {
  let now = start;
  const guard = new IntakeGuard(limits, new MemoryLimitStore(), () => now);
  return {
    guard,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

const MINUTE = 60_000;

describe("IntakeGuard", () => {
  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["x".repeat(101), "too-long"],
  ])("refuses %j before anything is spent", async (text, reason) => {
    const { guard } = setup();
    expect(await guard.admit("1.1.1.1", text, 0.1)).toMatchObject({
      ok: false,
      reason,
    });
  });

  it("limits each address per minute, and not other addresses", async () => {
    const { guard, advance } = setup();
    for (let i = 0; i < limits.perIpPerMinute; i++) {
      expect((await guard.admit("1.1.1.1", "a bot", 0.01)).ok).toBe(true);
    }
    const refused = await guard.admit("1.1.1.1", "a bot", 0.01);
    expect(refused).toMatchObject({ ok: false, reason: "rate-limited" });
    if (!refused.ok) expect(refused.retryAfterSeconds).toBeGreaterThan(0);
    expect((await guard.admit("2.2.2.2", "a bot", 0.01)).ok).toBe(true);

    advance(MINUTE + 1);
    expect((await guard.admit("1.1.1.1", "a bot", 0.01)).ok).toBe(true);
  });

  it("limits each address per day", async () => {
    const { guard, advance } = setup();
    for (let i = 0; i < limits.perIpPerDay; i++) {
      expect((await guard.admit("1.1.1.1", "a bot", 0.01)).ok).toBe(true);
      advance(MINUTE);
    }
    expect(await guard.admit("1.1.1.1", "a bot", 0.01)).toMatchObject({
      ok: false,
      reason: "rate-limited",
    });
  });

  it("never lets calls in flight reserve more than the daily budget", async () => {
    const { guard } = setup();
    const admitted = [];
    for (let i = 0; i < 100; i++) {
      const result = await guard.admit(`10.0.0.${i}`, "a bot", 0.3);
      if (result.ok) admitted.push(result);
    }
    expect(admitted).toHaveLength(3);
    expect(await guard.admit("10.0.1.1", "a bot", 0.3)).toMatchObject({
      ok: false,
      reason: "budget-spent",
    });
  });

  it("returns the unused part of a reservation once the real cost is known", async () => {
    const { guard } = setup();
    const first = await guard.admit("1.1.1.1", "a bot", 0.6);
    if (!first.ok) throw new Error("should be admitted");
    expect((await guard.admit("2.2.2.2", "a bot", 0.6)).ok).toBe(false);

    await guard.settle(first.reservation, 0.05);
    expect(await guard.spentToday()).toBeCloseTo(0.05);
    expect((await guard.admit("2.2.2.2", "a bot", 0.6)).ok).toBe(true);
  });

  it("starts a new budget at midnight UTC", async () => {
    const { guard, advance } = setup(Date.UTC(2026, 11, 17, 23, 59));
    const first = await guard.admit("1.1.1.1", "a bot", 0.9);
    if (!first.ok) throw new Error("should be admitted");
    await guard.settle(first.reservation, 0.9);
    expect((await guard.admit("2.2.2.2", "a bot", 0.9)).ok).toBe(false);

    advance(2 * MINUTE);
    expect((await guard.admit("2.2.2.2", "a bot", 0.9)).ok).toBe(true);
  });
});
