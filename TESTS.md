# Tests

Two suites, both run before every commit. Neither calls the paid LLM API or writes to Supabase.

| Suite   | Command            | Runs on                                       | Last result (2026-12-18) |
| ------- | ------------------ | --------------------------------------------- | ------------------------ |
| Unit    | `npm test`         | Vitest, in Node, with Postgres in memory      | 447 passed, 22 files     |
| Browser | `npm run test:e2e` | Playwright, a production build, desktop/phone | 34 passed                |

`npm run check` runs the format check, lint, type-check and the unit tests together.

## Unit tests (`src/**/*.test.ts`)

| Area                      | Files                                                                       | What they prove                                                                 |
| ------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Cost engine and catalogue | `src/lib/engine`, `src/lib/catalogue`                                       | Prices, levers and recommendations, against hand-worked figures                 |
| Workload form             | `src/lib/workload`                                                          | Validation, saved drafts and their limits                                       |
| Intake                    | `src/lib/intake`                                                            | Prompt, output checks, timeout, the per-address limit and the spend cap         |
| Reports and leads         | `src/lib/reports`                                                           | Recomputed saves, lead validation, the honeypot, email text, no lead in reports |
| Limits: SQL               | `src/lib/limits/migration.test.ts`                                          | The real migrations, run on PGlite (Postgres compiled to WebAssembly)           |
| Limits: stores            | `src/lib/limits/memory.test.ts`, `supabase.test.ts`, `rate-limiter.test.ts` | Windows, sharing, refusal on failure, the Supabase calls (fetch mocked)         |
| Secrets                   | `src/lib/server/secrets.test.ts`                                            | Secret keys are read only in `server-only` modules; none in the source          |

### Rate limits and the spend cap

| Requirement                                    | Covered by                                                                                                                                |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A limit is reached                             | `take_rate_limit` tests in `migration.test.ts`; `memory.test.ts`; `service.test.ts`; `guard.test.ts`                                      |
| A limit resets after the right window          | "allows again once the minute has passed", "caps the day…" in `migration.test.ts` and `memory.test.ts`                                    |
| Daily limits persist across restarts           | "keeps counting after a restart" (SQL); "keeps the day's count when a new process starts" (`rate-limiter.test.ts`)                        |
| Several requests share one limit               | "shares one limit between limiters on the same store" and "shares one budget between guards"                                              |
| Concurrent requests cannot pass a limit        | "lets exactly the limit through when requests arrive together" (SQL and memory); "never lets reservations arriving together pass the cap" |
| The spend cap blocks calls when exhausted      | "does not call the model once the budget is spent" in `handler.test.ts`                                                                   |
| Failed calls and retries cannot bypass the cap | "keeps the full worst case for calls that fail, so retrying cannot pass the budget"                                                       |
| The cap never exceeds $5                       | "never allows more than $5, whatever cap…" (SQL and memory)                                                                               |
| A store outage never lifts a limit             | "makes no call when the limits cannot be checked"; "refuses a save/lead rather than skipping the limit"                                   |
| Only the server can run the functions          | "lets only the server's role run the functions" in `migration.test.ts`                                                                    |

The spend-cap tests were checked against a broken cap: with the memory store's reservation made to
always succeed, 10 of them fail.

PGlite serves one connection, so the SQL concurrency tests show the functions' logic, not a race
between two database connections. The live check against Supabase below sends real simultaneous
requests over separate connections.

## Browser tests (`e2e/`)

They build the site and serve it on port 3100 with `REPORT_STORE=memory` and the AI turned off, so
they never write to Supabase or spend money. Intake answers are stubbed.

| File               | What it proves                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `landing.spec.ts`  | The landing page, its navigation, and the reduced-motion and no-WebGL fallbacks              |
| `workload.spec.ts` | The form, the intake flow, its failures, and the full report                                 |
| `report.spec.ts`   | Email asked only after results, the share link, the public page, the OG image                |
| `secrets.spec.ts`  | No secret key name or key shape in any HTML or script a browser downloads, or in API answers |

## Checks run by hand

| Check                                                                                                                                                                                                 | Result                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| A real report save and lead against the Supabase project (2026-12-18)                                                                                                                                 | Saved, read back, lead fields absent from the public page                               |
| The real secret key's value searched for in `.next/static` and `.next/server` (2026-12-18)                                                                                                            | Not found in either; 330 files scanned                                                  |
| 20 simultaneous `take_rate_limit` calls on one key against Supabase, each through its own store object, limit 3 a minute (2026-12-18)                                                                 | 3 allowed, 17 refused with Retry-After 60 s; a fresh store afterwards was still refused |
| The spend cap against Supabase, on test dates 2000-01-01 to 2000-01-04, with a stubbed model and no paid call (2026-12-18). Every test row was deleted afterwards and today's spend row was unchanged | 10 of 10 checks passed, listed below                                                    |

### The live spend-cap test

Each reservation went through its own store object, so requests reached Supabase over separate
connections. Every row the test wrote was deleted afterwards by exact date or key (4 in `llm_spend`,
11 in `rate_limit_hits`), and today's real spend row was read before and after: unchanged.

| Check                                                                       | Result                                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 50 simultaneous $0.12 reservations against the $4.50 budget                 | 37 succeeded, total $4.44                                           |
| $0.06 to the boundary, then $0.01                                           | $0.06 accepted (total $4.50), $0.01 refused                         |
| 60 simultaneous $0.10 reservations with a $100 cap requested                | 50 succeeded, total $5.00: the database's ceiling held              |
| A further $0.01 with a $100 cap requested                                   | Refused                                                             |
| Settle $0.12 reserved to $0.01 actual, then reserve $0.11                   | $4.39 after settling; $0.11 accepted, total $4.50                   |
| Settle with a negative actual cost                                          | No change                                                           |
| Settle $0.01 reserved to $0.20 actual                                       | Total $4.69, above the cap (see below)                              |
| Settle on a day with no row                                                 | No row created                                                      |
| The real guard and handler: the model call succeeds, settlement fails       | The answer is returned; the full worst case ($0.1167) stays counted |
| The real guard and handler: 10 failing calls on a budget of 3.5 worst cases | 3 model calls, then `budget-spent`; total $0.3501 of $0.4084        |

**Known gap.** Settlement does not check the cap. If a call ever cost more than its reservation,
the day's total would end above the cap, as the $0.20 row shows. The reservation is built as an
upper bound (here $0.1167 against a typical $0.018), so this needs an estimate that undercounts,
but the database does not prevent it.

## Not covered

- Real Safari and Firefox, and a real phone with touch: the browser tests use Chrome.
- A live LLM call: the intake is tested with stubbed model calls only.
- Sending email: Resend is not configured.
