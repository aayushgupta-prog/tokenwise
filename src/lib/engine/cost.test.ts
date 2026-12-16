import { describe, expect, it } from "vitest";
import { findModel } from "@/lib/catalogue";
import { cacheHitRate, monthlyCost } from "./cost";
import { BIG, LINE } from "./fixtures";

const PLAIN = { cached: false, batched: false };
const CACHED = { cached: true, batched: false };
const BATCHED = { cached: false, batched: true };

describe("monthlyCost", () => {
  it("multiplies tokens by the published price", () => {
    expect(monthlyCost(BIG, LINE, PLAIN)).toBeCloseTo(30_000);
  });

  it("matches a real price worked out by hand", () => {
    // 40,000 x (2,400 x $2 + 300 x $10) / 1M = $312
    const line = {
      ...LINE,
      requestsPerMonth: 40_000,
      inputTokens: 2_400,
      outputTokens: 300,
    };
    expect(monthlyCost(findModel("gpt-6.2-sol"), line, PLAIN)).toBeCloseTo(312);
  });

  it("bills cached repeats at the read rate for hits and full price for misses", () => {
    // Half of 2,000 tokens repeat and 90% hit: 900 x $1 + 1,100 x $10 + 200 x $50
    const line = { ...LINE, repeatedInputShare: 0.5 };
    expect(monthlyCost(BIG, line, CACHED)).toBeCloseTo(21_900);
  });

  it("bills misses at the write rate when the provider charges for writes", () => {
    const model = { ...BIG, standard: { ...BIG.standard, cacheWrite: 12.5 } };
    const line = { ...LINE, repeatedInputShare: 0.5 };
    // 900 x $1 + 100 x $12.50 + 1,000 x $10 + 200 x $50
    expect(monthlyCost(model, line, CACHED)).toBeCloseTo(22_150);
  });

  it("gives no cache discount below the provider's minimum prefix", () => {
    const line = { ...LINE, repeatedInputShare: 0.49 };
    expect(monthlyCost(BIG, line, CACHED)).toBeCloseTo(30_000);
  });

  it("applies the batch rate only to requests that can wait", () => {
    const line = { ...LINE, deferrableShare: 0.4 };
    expect(monthlyCost(BIG, line, BATCHED)).toBeCloseTo(24_000);
  });

  it("charges the standard rate when a provider has no batch discount", () => {
    const line = { ...LINE, deferrableShare: 0.4 };
    expect(monthlyCost({ ...BIG, batch: null }, line, BATCHED)).toBeCloseTo(
      30_000,
    );
  });

  it("does not stack Groq's cache and batch discounts", () => {
    const line = { ...LINE, repeatedInputShare: 0.9, deferrableShare: 1 };
    const groq = findModel("groq/gpt-oss-120b");
    expect(monthlyCost(groq, line, { cached: true, batched: true })).toBe(
      monthlyCost(groq, line, BATCHED),
    );
  });

  it("switches the whole request to long-context rates above the threshold", () => {
    const haiku = findModel("claude-haiku-5-5");
    const at = (inputTokens: number) =>
      monthlyCost(haiku, { ...LINE, inputTokens, outputTokens: 0 }, PLAIN);
    expect(at(100_000)).toBeCloseTo(10_000);
    expect(at(200_000)).toBeCloseTo(100_000);
  });
});

describe("cacheHitRate", () => {
  it("rises with traffic but never passes 90%", () => {
    const quiet = cacheHitRate(1_000, 5);
    const busy = cacheHitRate(10_000, 5);
    expect(quiet).toBeLessThan(busy);
    expect(cacheHitRate(10_000_000, 5)).toBe(0.9);
  });

  it("is low when requests usually arrive after the entry has expired", () => {
    // 1,000 a month is one every 44 minutes, against a 5-minute lifetime.
    expect(cacheHitRate(1_000, 5)).toBeCloseTo(0.108, 3);
  });
});
