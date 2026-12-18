import { describe, expect, it } from "vitest";
import { MemoryLimitStore } from "./memory";
import { RateLimiter, limitKey } from "./rate-limiter";

describe("limitKey", () => {
  it("scopes the key by route and never holds the raw address", () => {
    const key = limitKey("lead", "203.0.113.7");
    expect(key.startsWith("lead:")).toBe(true);
    expect(key).not.toContain("203.0.113.7");
    expect(key.length).toBeLessThanOrEqual(100);
    expect(limitKey("lead", "203.0.113.7")).toBe(key);
    expect(limitKey("save", "203.0.113.7")).not.toBe(key);
  });
});

describe("RateLimiter", () => {
  it("counts addresses apart", async () => {
    const limiter = new RateLimiter(new MemoryLimitStore(), "lead", {
      perMinute: 1,
      perDay: 10,
    });
    expect((await limiter.check("a", 0)).ok).toBe(true);
    expect((await limiter.check("b", 0)).ok).toBe(true);
    expect((await limiter.check("a", 0)).ok).toBe(false);
  });

  it("shares one limit between limiters on the same store, as instances do", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 3, perDay: 10 };
    const instanceA = new RateLimiter(store, "lead", limit);
    const instanceB = new RateLimiter(store, "lead", limit);
    expect((await instanceA.check("a", 0)).ok).toBe(true);
    expect((await instanceB.check("a", 0)).ok).toBe(true);
    expect((await instanceA.check("a", 0)).ok).toBe(true);
    expect((await instanceB.check("a", 0)).ok).toBe(false);
  });

  it("keeps the day's count when a new process starts on the same store", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 100, perDay: 2 };
    await new RateLimiter(store, "save", limit).check("a", 0);
    await new RateLimiter(store, "save", limit).check("a", 61_000);
    const restarted = new RateLimiter(store, "save", limit);
    expect((await restarted.check("a", 3_600_000)).ok).toBe(false);
  });

  it("keeps routes apart", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 1, perDay: 10 };
    expect((await new RateLimiter(store, "lead", limit).check("a", 0)).ok).toBe(
      true,
    );
    expect((await new RateLimiter(store, "save", limit).check("a", 0)).ok).toBe(
      true,
    );
  });
});
