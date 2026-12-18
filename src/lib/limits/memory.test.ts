import { describe, expect, it } from "vitest";
import { MemoryLimitStore } from "./memory";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

describe("MemoryLimitStore.take", () => {
  it("allows the per-minute count, then says when to retry", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 2, perDay: 10 };
    expect(await store.take("k", limit, 0)).toEqual({ ok: true });
    expect(await store.take("k", limit, 1_000)).toEqual({ ok: true });
    expect(await store.take("k", limit, 2_000)).toEqual({
      ok: false,
      retryAfterSeconds: 58,
    });
  });

  it("allows again once the minute has passed", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 1, perDay: 10 };
    await store.take("k", limit, 0);
    expect((await store.take("k", limit, MINUTE - 1)).ok).toBe(false);
    expect((await store.take("k", limit, MINUTE + 1)).ok).toBe(true);
  });

  it("caps the day and lifts it a day after the oldest request", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 100, perDay: 3 };
    for (const t of [0, 61_000, 122_000])
      expect((await store.take("k", limit, t)).ok).toBe(true);
    expect(await store.take("k", limit, 200_000)).toEqual({
      ok: false,
      retryAfterSeconds: 86_200,
    });
    expect((await store.take("k", limit, DAY + 1)).ok).toBe(true);
  });

  it("does not count refused requests unless asked to", async () => {
    const store = new MemoryLimitStore();
    const limit = { perMinute: 1, perDay: 10 };
    await store.take("k", limit, 0);
    for (let t = 1; t < 50; t += 1) await store.take("k", limit, t * 1_000);
    expect((await store.take("k", limit, MINUTE + 1)).ok).toBe(true);

    const counted = { ...limit, countRefused: true };
    await store.take("c", counted, 0);
    await store.take("c", counted, 30_000);
    expect((await store.take("c", counted, MINUTE + 1)).ok).toBe(false);
  });

  it("lets exactly the limit through when requests arrive together", async () => {
    const store = new MemoryLimitStore();
    const results = await Promise.all(
      Array.from({ length: 25 }, () =>
        store.take("k", { perMinute: 3, perDay: 10 }, 0),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(3);
  });
});

describe("MemoryLimitStore spend", () => {
  it("refuses a reservation that would pass the cap", async () => {
    const store = new MemoryLimitStore();
    expect(await store.reserveSpend("2026-12-19", 4, 4.5)).toBe(true);
    expect(await store.reserveSpend("2026-12-19", 0.6, 4.5)).toBe(false);
  });

  it("never allows more than $5, whatever cap is asked for", async () => {
    const store = new MemoryLimitStore();
    expect(await store.reserveSpend("2026-12-19", 5.01, 100)).toBe(false);
    expect(await store.reserveSpend("2026-12-19", 5, 100)).toBe(true);
  });

  it("keeps reservations arriving together within the cap", async () => {
    const store = new MemoryLimitStore();
    const results = await Promise.all(
      Array.from({ length: 50 }, () =>
        store.reserveSpend("2026-12-19", 0.12, 4.5),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(37);
    expect(await store.spent("2026-12-19")).toBeLessThanOrEqual(4.5);
  });

  it("is one process's memory: a new process starts from zero", async () => {
    const first = new MemoryLimitStore();
    await first.reserveSpend("2026-12-19", 4.5, 4.5);
    // This is why deployments use the Supabase store (see migration.test.ts).
    expect(await new MemoryLimitStore().spent("2026-12-19")).toBe(0);
  });
});
