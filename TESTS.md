# Tests

Two suites, both run before every commit. Neither calls the paid LLM API or writes to Supabase.

| Suite   | Command            | Runs on                                       | Last result (2026-12-20) |
| ------- | ------------------ | --------------------------------------------- | ------------------------ |
| Unit    | `npm test`         | Vitest, in Node, with Postgres in memory      | 490 passed, 26 files     |
| Browser | `npm run test:e2e` | Playwright, a production build, desktop/phone | 42 passed                |

`npm run check` runs the format check, lint, type-check and the unit tests together.

## Unit tests (`src/**/*.test.ts`)

Run one file with `npx vitest run <file>`.

| File                                            | What it covers                                                                                                                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/engine/cost.test.ts`                   | Cost of one line: token prices, cache hits, misses and writes, batch rates, long-context rates, hit rate                                                                                                   |
| `src/lib/engine/optimise.test.ts`               | Recommendations and levers. **Proves savings are not counted twice,** for a worked case and for every model, task and quality in the catalogue. Also routing, committed capacity and the top three options |
| `src/lib/catalogue/models.test.ts`              | At least six providers, sane prices, and every model's input and output price matching PRICING_SOURCES.md                                                                                                  |
| `src/lib/catalogue/tiers.test.ts`               | Scores become tiers by the cut-offs, no score means no recommendation, and every tier matches MODEL_TIERS.md                                                                                               |
| `src/lib/intake/validate.test.ts`               | **LLM output validation:** accepts output that fits the schema, rejects output that does not, and marks guessed fields                                                                                     |
| `src/lib/intake/extract.test.ts`                | **LLM output handling:** invalid output, no workload, failed call, timeout, and a call that ignores cancellation                                                                                           |
| `src/lib/intake/gemini.test.ts`                 | **The Gemini call:** what is sent, thinking counted as output, and replies that are cut off, not JSON, missing usage or an HTTP error (fetch mocked)                                                       |
| `src/lib/intake/stated.test.ts`                 | A number counts as stated only if the visitor wrote it: misread and calculated numbers, 40k, 2 lakh, and chats that are not requests                                                                       |
| `src/lib/intake/region.test.ts`                 | Where Google's terms rule out the free tier                                                                                                                                                                |
| `src/lib/intake/prompt.test.ts`                 | The prompt matches PROMPTS.md, offers every model, and a description cannot close its own tag                                                                                                              |
| `src/lib/intake/guard.test.ts`                  | Per-address limits and the daily budget, including calls in flight and the reset at midnight UTC                                                                                                           |
| `src/lib/intake/handler.test.ts`                | One request from start to finish: off, rate-limited, over budget, failed, limits unreachable, and a call that costs more than it reserved                                                                  |
| `src/lib/limits/migration.test.ts`              | The real migrations on PGlite, which is Postgres compiled to WebAssembly: limits, spend cap and access rules                                                                                               |
| `src/lib/limits/memory.test.ts`                 | The in-memory limits behave as the database ones do                                                                                                                                                        |
| `src/lib/limits/rate-limiter.test.ts`           | Keys never hold a raw address; counts are shared across instances and kept apart by route                                                                                                                  |
| `src/lib/limits/supabase.test.ts`               | The calls sent to Supabase, and refusal when an answer is missing or not recognised (fetch mocked)                                                                                                         |
| `src/lib/reports/service.test.ts`               | Saves recomputed on the server, lead validation, the hidden bot field, and **no email or company in a public report**                                                                                      |
| `src/lib/reports/email.test.ts`                 | The email's link, figures and wording, no false "close to the cheapest", and HTML escaping                                                                                                                 |
| `src/lib/reports/headline.test.ts`              | A shared report's headline: a small but wasteful bill is never called close to the cheapest                                                                                                                |
| `src/lib/report/explain.test.ts`                | The one-sentence reason, the trade-off text and the chart's steps                                                                                                                                          |
| `src/lib/workload/draft.test.ts`                | Reading amounts such as 30k, form validation, restoring a saved draft, and clearing a guess mark on edit                                                                                                   |
| `src/lib/workload/token-volume.test.ts`         | The landing page meter's token arithmetic                                                                                                                                                                  |
| `src/lib/workload/request-wall.test.ts`         | The landing page's drawing of repeated input                                                                                                                                                               |
| `src/lib/format/date.test.ts`                   | Dates keep their calendar day in any time zone                                                                                                                                                             |
| `src/lib/server/secrets.test.ts`                | Secret keys are read only in `server-only` modules, and none is in the source                                                                                                                              |
| `src/components/landing/report-example.test.ts` | The landing page's sample report adds up and follows the engine's routing rule                                                                                                                             |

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

| File               | What it proves                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `landing.spec.ts`  | The landing page, its navigation, the reduced-motion and no-WebGL fallbacks, and the share image and X card              |
| `workload.spec.ts` | The form, the intake flow, its failures, and the full report                                                             |
| `report.spec.ts`   | Email asked only after results, the share link, the public page, the OG image, and the message for a small wasteful bill |
| `secrets.spec.ts`  | No secret key name or key shape in any HTML or script a browser downloads, or in API answers                             |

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

**Above the cap, on purpose.** Settlement records the real cost even when it passes the cap, as the
$0.20 row shows, because hiding it would let later calls spend money that is already gone. The
reservation is built as an upper bound (in this test, at Claude Opus 5.5
prices, $0.1167 against a typical $0.018). Since 2026-12-19 the
server also logs any call that passes its reservation, and its budget cannot be set above $4.50, which
leaves $0.50 for calls already in flight.

### The live site

On 2026-12-19 the site at https://tokenwise-iota.vercel.app was tried by hand-run script in a clean Chrome:

- Manual entry: 30,000 requests of 8,000 input and 500 output tokens on Claude Sonnet 5.5 came to $630 a
  month, which matches the sum done by hand.
- The Gemini intake filled in two lines from the brief's example. The test ran from India, so the switch-off
  for the EEA, Switzerland and the UK was not tried live.
- A report and a lead were saved. The shared page opened in a fresh browser without the visitor's email,
  company or role.
- The lead form refused the fourth request in a minute, also when the request claimed another address.
- None of the 225 responses checked held a secret value, and `.env.local` is not served.
- No sideways scroll at 320, 390 and 1440 px. Lighthouse on mobile gave 100 for performance,
  accessibility and best practices on `/`, `/estimate` and a shared report.

On 2026-12-20 the whole journey was run again in Chrome, before the Day 6 fixes were deployed. All 18 checks
passed: landing page, buttons, one live Gemini call, the fallback after a simulated AI failure, form errors,
reload, the estimate, a share link, its preview image, the shared page at phone size, and no sideways scroll
at 320, 390 and 768 px. It saved one report, named as a test, and no lead.

The new error page was checked locally by pointing the build at a database address that does not answer.

## Not covered

- Real Safari and Firefox, and a real phone with touch: the browser tests use Chrome.
- A live LLM call in the automated tests, which use stubbed replies. The live API was tried by hand on
  2026-12-19 with eight descriptions, and once through the page in Chrome. See `PROMPTS.md`.
- Sending email: Resend is not configured.
