import { describe, expect, it } from "vitest";
import { RateLimiter } from "./rate-limit";

describe("RateLimiter", () => {
  it("allows the per-minute count, then says when to retry", () => {
    const limiter = new RateLimiter({ perMinute: 2, perDay: 10 });
    expect(limiter.check("a", 0)).toEqual({ ok: true });
    expect(limiter.check("a", 1_000)).toEqual({ ok: true });
    expect(limiter.check("a", 2_000)).toEqual({
      ok: false,
      retryAfterSeconds: 58,
    });
    expect(limiter.check("a", 60_001)).toEqual({ ok: true });
  });

  it("counts addresses apart", () => {
    const limiter = new RateLimiter({ perMinute: 1, perDay: 10 });
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("b", 0).ok).toBe(true);
  });

  it("caps the day", () => {
    const limiter = new RateLimiter({ perMinute: 100, perDay: 3 });
    for (const t of [0, 61_000, 122_000])
      expect(limiter.check("a", t).ok).toBe(true);
    const refused = limiter.check("a", 200_000);
    expect(refused).toEqual({ ok: false, retryAfterSeconds: 86_200 });
  });

  it("does not count refused requests", () => {
    const limiter = new RateLimiter({ perMinute: 1, perDay: 10 });
    limiter.check("a", 0);
    for (let t = 1; t < 50; t += 1) limiter.check("a", t * 1_000);
    expect(limiter.check("a", 60_001).ok).toBe(true);
  });
});
