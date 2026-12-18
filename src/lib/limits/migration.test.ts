import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

/**
 * Runs the real migrations on Postgres in memory (PGlite), so these tests check
 * the SQL that Supabase runs, not a copy of its logic. PGlite serves one
 * connection, so true cross-connection races are checked against Supabase by
 * hand (TESTS.md); the locks that make them safe are the ones tested here.
 */
const MIGRATIONS = path.join(process.cwd(), "supabase", "migrations");

async function database(): Promise<PGlite> {
  const db = new PGlite();
  // Supabase's roles, which the migrations grant and revoke on.
  await db.exec(
    "create role anon; create role authenticated; create role service_role;",
  );
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(path.join(MIGRATIONS, file), "utf8"));
  }
  return db;
}

interface Take {
  allowed: boolean;
  retry_after_seconds: number;
}

let db: PGlite;

beforeEach(async () => {
  db = await database();
});

afterEach(async () => {
  await db.close();
});

async function take(
  key: string,
  perMinute: number,
  perDay: number,
  countRefused = false,
): Promise<Take> {
  const result = await db.query<Take>(
    "select * from public.take_rate_limit($1, $2, $3, $4)",
    [key, perMinute, perDay, countRefused],
  );
  return result.rows[0];
}

/** Moves a key's recorded requests into the past, as time passing would. */
async function age(key: string, seconds: number) {
  await db.query(
    "update public.rate_limit_hits set at = at - make_interval(secs => $2) where key = $1",
    [key, seconds],
  );
}

async function reserve(day: string, amount: number, cap: number) {
  const result = await db.query<{ ok: boolean }>(
    "select public.reserve_llm_spend($1, $2, $3) as ok",
    [day, amount, cap],
  );
  return result.rows[0].ok;
}

async function spent(day: string): Promise<number> {
  const result = await db.query<{ spent_usd: string }>(
    "select spent_usd from public.llm_spend where day = $1",
    [day],
  );
  return Number(result.rows[0]?.spent_usd ?? 0);
}

describe("take_rate_limit", () => {
  it("allows the per-minute count, then refuses with a wait", async () => {
    expect((await take("lead:a", 3, 10)).allowed).toBe(true);
    expect((await take("lead:a", 3, 10)).allowed).toBe(true);
    expect((await take("lead:a", 3, 10)).allowed).toBe(true);
    const refused = await take("lead:a", 3, 10);
    expect(refused.allowed).toBe(false);
    expect(refused.retry_after_seconds).toBeGreaterThan(0);
    expect(refused.retry_after_seconds).toBeLessThanOrEqual(60);
  });

  it("allows again once the minute has passed", async () => {
    for (let i = 0; i < 3; i++) await take("lead:a", 3, 10);
    expect((await take("lead:a", 3, 10)).allowed).toBe(false);
    await age("lead:a", 61);
    expect((await take("lead:a", 3, 10)).allowed).toBe(true);
  });

  it("caps the day, and says to wait until the oldest request is a day old", async () => {
    for (let i = 0; i < 3; i++) {
      expect((await take("save:a", 100, 3)).allowed).toBe(true);
      await age("save:a", 120);
    }
    const refused = await take("save:a", 100, 3);
    expect(refused.allowed).toBe(false);
    // The oldest request is 6 minutes old, so about 23 h 54 min remain.
    expect(refused.retry_after_seconds).toBeGreaterThan(86_000);
    await age("save:a", 86_400);
    expect((await take("save:a", 100, 3)).allowed).toBe(true);
  });

  it("keeps keys apart", async () => {
    expect((await take("lead:a", 1, 10)).allowed).toBe(true);
    expect((await take("lead:b", 1, 10)).allowed).toBe(true);
    expect((await take("save:a", 1, 10)).allowed).toBe(true);
    expect((await take("lead:a", 1, 10)).allowed).toBe(false);
  });

  it("does not count refused requests unless asked to", async () => {
    await take("lead:a", 1, 10);
    for (let i = 0; i < 20; i++) await take("lead:a", 1, 10);
    const rows = await db.query("select 1 from public.rate_limit_hits");
    expect(rows.rows).toHaveLength(1);
    await age("lead:a", 61);
    expect((await take("lead:a", 1, 10)).allowed).toBe(true);
  });

  it("counts refused requests for the intake, so retrying keeps it shut", async () => {
    expect((await take("intake:a", 1, 10, true)).allowed).toBe(true);
    await age("intake:a", 30);
    expect((await take("intake:a", 1, 10, true)).allowed).toBe(false);
    // The first request has left the minute, the refused one has not.
    await age("intake:a", 31);
    expect((await take("intake:a", 1, 10, true)).allowed).toBe(false);
  });

  it("lets exactly the limit through when requests arrive together", async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, () => take("lead:burst", 3, 10)),
    );
    expect(results.filter((r) => r.allowed)).toHaveLength(3);
  });

  it("keeps counting after a restart, because the counts live in the table", async () => {
    for (let i = 0; i < 3; i++) await take("lead:a", 3, 10);
    // A new server process holds nothing in memory; only the table remembers.
    const reopened = await db.query<Take>(
      "select * from public.take_rate_limit('lead:a', 3, 10, false)",
    );
    expect(reopened.rows[0].allowed).toBe(false);
  });

  it("drops rows older than a day", async () => {
    await take("lead:old", 3, 10);
    await age("lead:old", 86_401);
    await take("lead:new", 3, 10);
    const keys = await db.query<{ key: string }>(
      "select key from public.rate_limit_hits",
    );
    expect(keys.rows.map((r) => r.key)).toEqual(["lead:new"]);
  });
});

describe("reserve_llm_spend and settle_llm_spend", () => {
  const day = "2026-12-19";

  it("reserves within the cap and refuses past it", async () => {
    expect(await reserve(day, 2, 4.5)).toBe(true);
    expect(await reserve(day, 2, 4.5)).toBe(true);
    expect(await reserve(day, 0.6, 4.5)).toBe(false);
    expect(await spent(day)).toBe(4);
  });

  it("never lets reservations arriving together pass the cap", async () => {
    const results = await Promise.all(
      Array.from({ length: 50 }, () => reserve(day, 0.12, 4.5)),
    );
    expect(results.filter(Boolean)).toHaveLength(37);
    expect(await spent(day)).toBeLessThanOrEqual(4.5);
  });

  it("never allows more than $5, whatever cap the server asks for", async () => {
    expect(await reserve(day, 4, 100)).toBe(true);
    expect(await reserve(day, 1.01, 100)).toBe(false);
    expect(await reserve(day, 6, 100)).toBe(false);
    expect(await spent(day)).toBe(4);
  });

  it("refuses a negative amount", async () => {
    expect(await reserve(day, -1, 4.5)).toBe(false);
  });

  it("settles a reservation to the real cost", async () => {
    await reserve(day, 0.12, 4.5);
    await db.query("select public.settle_llm_spend($1, 0.12, 0.01)", [day]);
    expect(await spent(day)).toBeCloseTo(0.01);
  });

  it("keeps each day apart", async () => {
    expect(await reserve(day, 4.5, 4.5)).toBe(true);
    expect(await reserve("2026-12-20", 4.5, 4.5)).toBe(true);
  });
});

describe("access", () => {
  it("lets only the server's role run the functions", async () => {
    const rights = await db.query<{ role: string; fn: string; ok: boolean }>(`
      select r.role, f.fn, has_function_privilege(r.role, f.fn, 'execute') as ok
      from (values ('anon'), ('authenticated'), ('service_role')) as r(role),
           (values ('public.take_rate_limit(text, integer, integer, boolean)'),
                   ('public.reserve_llm_spend(date, numeric, numeric)'),
                   ('public.settle_llm_spend(date, numeric, numeric)')) as f(fn)
    `);
    for (const row of rights.rows) {
      expect(row.ok, `${row.role} on ${row.fn}`).toBe(
        row.role === "service_role",
      );
    }
  });

  it("turns on row-level security for the new tables", async () => {
    const tables = await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relname in ('rate_limit_hits', 'llm_spend')",
    );
    expect(tables.rows).toHaveLength(2);
    expect(tables.rows.every((t) => t.relrowsecurity)).toBe(true);
  });
});
