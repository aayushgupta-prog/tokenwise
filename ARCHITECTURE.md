# Architecture

Status on 2026-12-20: everything below is built and live at https://tokenwise-iota.vercel.app, except
email. Email is written for Resend but not configured, because the project has no sending domain, so the
site sends none and says so.

## System

```mermaid
flowchart LR
  visitor([Visitor]) --> landing[Landing page<br/>token meter]
  landing --> form[Workload form<br/>saved in the browser]
  form -- description --> intake[Intake route<br/>/api/intake]
  intake -- guarded call --> llm[(Gemini API)]
  intake -- limits, budget --> db
  llm -- JSON --> schema{Zod schema}
  schema -- valid --> review[Review and edit<br/>inferred fields marked]
  schema -- invalid, slow or capped --> form
  form --> review
  review --> engine[Cost engine<br/>pure TypeScript]
  catalogue[(Model catalogue<br/>prices, tiers, sources)] --> engine
  engine --> results[Results page]
  results -- lines only --> api[Report and lead routes<br/>recompute, rate-limit]
  api --> db[(Supabase<br/>reports, leads,<br/>limits, LLM spend)]
  api --> mail[Resend email]
  db -- reports table only --> share[Public report /r/id<br/>share image, X card]
  share -- start your own --> form
```

## Data flow: from a sentence to a report

1. The visitor describes their workload, or fills in the form directly.
2. The intake route checks input length, then the per-IP limit, then reserves the call's worst-case
   cost against the daily budget, and only then calls the LLM once.
3. The reply is checked with a strict Zod schema: known models, whole numbers, percentages from 0 to
   100, and requests that fit the context window. Anything that fails goes to the manual form with a
   message. Model output is treated as untrusted input, and the browser checks the route's answer again.
4. The visitor reviews every field. Values the description did not state are marked "Our guess" until
   edited. No cost is calculated before the visitor presses Calculate savings.
5. The engine, a pure function of workload and catalogue, returns costs, lever savings and reasons.
6. Saving sends only the lines. The server checks them with the same schema and rules as the form,
   recomputes the report, and stores the lines, the result and the price-check date under a random
   12-character id (72 bits). Totals sent by the browser are ignored.
7. The email form appears only under the results. Its request names a saved report; email, company,
   role and spend band go to the leads table, then Resend sends one email with the report's link.
8. The public page `/r/<id>` reads the reports table only, so the visitor's details cannot reach it.
   It is not indexed, because line names are the visitor's own words, and ends with a link to start
   an estimate of one's own. Its share image is drawn from the saved figures.

## Lever order

| Order | Lever              | Applied to                                  | Why here                                                                                                 |
| ----- | ------------------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1     | Downgrade          | The whole line                              | It sets the prices every later lever depends on                                                          |
| 2     | Routing            | Lines that keep their current model         | A line that moved has no expensive model left to route away from                                         |
| 3     | Prompt caching     | Repeated input, at the resulting model rate | Caching on a replaced model is not a real saving                                                         |
| 4     | Batch              | The share that can wait                     | Whether batch and cache discounts combine differs by provider, so each model carries its own batch rates |
| 5     | Committed capacity | The remaining bill                          | Shown separately: it needs a Meterline contract, so it never inflates the headline                       |

Each lever receives the bill left by the one before it, and its saving is the difference. The savings
therefore add up to `current - optimised` by construction. Tests assert it, including for every model, task and
quality setting in the real catalogue.

## How the engine decides

It prices three kinds of plan for each line: keep the current model, keep it and route easy requests, or
move to a model that meets the required tier. Each plan gets caching and batch if they lower its bill.
The cheapest plan wins, with two limits:

- A change must beat the optimised current setup by 10%, because a new model means new prompts and testing.
- A model from the current provider wins if it costs within 5% of the cheapest.

Legacy models can be priced as a starting point but are never recommended. Discounts the user already
has are in their current bill and are not counted as savings.

## Assumptions

These are our judgement, not published facts. They live in `src/lib/engine/assumptions.ts`, or in the
catalogue where they describe one provider.

| Assumption                          | Value                                                                           | Why                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Easy requests sent to a small model | Classification 50%, summarisation 40%, chat 30%, RAG 30%, code 20%, agentic 10% | Highest where answers are short and easy to check, lowest where an early mistake spoils later steps |
| Router's small model                | One tier below the requirement, never below basic                               | Easy requests tolerate one step down, not two                                                       |
| Cache hit rate                      | Depends on traffic and cache lifetime, at most 90%                              | A prefix expires between requests on quiet traffic, so caching can cost more than it saves          |
| Request timing                      | Random arrivals at a steady average rate                                        | Real traffic has peaks, which would raise the hit rate                                              |
| Caching in batch jobs               | Same hit rate as live traffic                                                   | Providers describe it as best effort                                                                |
| Committed capacity                  | 20% off what is left                                                            | The brief's flat 20% off list price, assumed to apply equally to cached and batch rates             |
| Tokens after a switch               | Unchanged                                                                       | Tokenisers and reasoning length differ between models, so a real bill will vary                     |

When a user must stay on a frontier model, routing is offered as an option but left out of the total.

## Why this stack

- **Next.js and TypeScript.** Public reports need server-rendered metadata and generated share images,
  and the LLM key needs a server. One deployable covers both. A Vite SPA would need a second service.
- **Tailwind CSS with our own tokens.** Colours, type and radii are defined once in
  `src/app/globals.css`. No component kit, so the share image and the page look like one product.
- **Zod.** Checks the LLM output, the route's answer in the browser, and drafts restored from storage.
  The same schema, converted to JSON Schema, is the structured output format sent to the API.
- **Gemini API, through `fetch`.** The free tier costs nothing, which this project needs. The call is one
  POST in `src/lib/intake/gemini.ts`, so no SDK is installed. The price is privacy: on the free tier
  Google may use the text to improve its products and people may read it. The form says so.
- **Supabase.** Postgres with row-level security, so the split between public reports and
  private leads is enforced by the database as well as by code.
- **Vitest and Playwright.** The engine and intake logic are pure, so most risk is covered by fast unit
  tests. Playwright checks what only a browser can: the form surviving a reload, and each fallback.
  It runs the installed Chrome against a production build, with the AI off and its replies stubbed.

- **GSAP, Lenis and Three.js.** Motion and the landing page's 3D scene. GSAP is free to use and its source
  can be read, but its "Standard 'no charge' license" is not an open-source licence. The others are MIT.

Version notes: TypeScript is pinned to 6.0 and ESLint to 9.39. `eslint-config-next` 16.5 does not
support TypeScript 7, and several of its plugins do not yet accept ESLint 10.

## Bounding LLM cost and latency

The LLM is called in one place, `src/lib/intake/server.ts`, once per press of "Fill in the form".

- **Input.** At most 2,000 characters, checked in the browser and again on the server. Request bodies
  over 16 KB are refused.
- **Output.** At most 4,096 tokens, thinking included, at low effort.
- **Time.** 25 seconds in all. The call is repeated once, only after a 503, which Gemini sends when it is
  too busy to start. The browser gives up at 35 seconds.
- **Money.** Before each call the route reserves the most that call could cost: every byte of input
  priced as a token, plus the full output allowance, at the model's catalogue price. Calls run only
  while reservations and real spend together stay under the daily budget, so requests arriving at the
  same moment cannot overshoot it. When the call ends, the reservation becomes the real cost from the
  usage report. If no usage comes back, after a timeout for example, the full reservation stays spent.
  The reservation is one atomic statement in Supabase (`reserve_llm_spend`), so every server instance
  draws on the same budget and a restart does not reset it.
- **Budget.** $4.50 a UTC day. `INTAKE_DAILY_BUDGET_USD` can lower it but not raise it. On Gemini 3.5
  Flash-Lite a call reserves $0.013 to $0.015, depending on the length and script of the description, so at
  least 300 calls fit in a day. Spend is counted at Google's paid prices even while the key is on the
  free tier and nothing is charged, so the cap already holds if billing is ever turned on.
- **Google's own limits.** The free tier also caps requests a minute and a day. Past that, Gemini answers
  429, the visitor is sent to the form, and the reservation stays spent because no usage comes back.
- **Region.** Google's terms keep the free tier from serving visitors in the European Economic Area,
  Switzerland and the United Kingdom. The route answers 403 there without calling the model, going by
  the country header Vercel sets. A request with no country header is let through.

### Abuse protection, and what a visitor sees

| Limit                               | Value                  | When it is hit                                                                   |
| ----------------------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| Description length                  | 2,000 characters       | The box stops accepting text. The server refuses longer text with 413            |
| Per address, per minute             | 3 calls                | 429 with Retry-After. The page says when to try again and offers the form        |
| Per address, per day                | 20 calls               | The same                                                                         |
| Daily budget                        | $4.50                  | 503. The page says the helper has used today's budget and resets at midnight UTC |
| No key, or AI turned off            | `INTAKE_ENABLED=false` | 503. The page says the helper is off. The form works the same                    |
| Timeout, failed call, invalid reply | 25 seconds             | The page names what happened, and adds an empty line if the form has none        |

The visitor's address is the first entry of `x-forwarded-for`, which the hosting platform sets. If a
host passes on a forged value, a visitor could dodge the per-address limits, but not the budget,
which everyone shares.

### Where limits and spend are counted

Every per-address limit and the day's LLM spend live in Supabase, in two tables made by
`supabase/migrations/20261219000000_durable_limits.sql`. Each check is one database function, so it
is shared by every server instance, survives restarts and deploys, and cannot race:

| Function            | What it does                                                         | Why concurrent requests cannot pass it                                  |
| ------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `take_rate_limit`   | Counts the key's requests over the last minute and day, then records | A transaction lock on the key makes requests for one key take turns     |
| `reserve_llm_spend` | Adds a call's worst case to the day only if it stays within the cap  | One `insert … on conflict do update … where`, which locks the day's row |
| `settle_llm_spend`  | Swaps the reservation for the real cost                              | One `update` statement                                                  |

- **Keys.** A route and a SHA-256 hash of the address (`lead:…`, `save:…`, `intake:…`). Raw
  addresses are never stored. The hash has no secret added, so someone who could read the table could
  still test a guessed address against it. Rows older than a day are deleted as new requests arrive.
- **The $5 ceiling is in the database too.** `reserve_llm_spend` caps at the lower of the server's
  budget and $5, so a wrong setting cannot raise it.
- **Access.** Row-level security is on with no policies, the browser keys have no table rights, and
  only `service_role` may run the functions (Postgres lets everyone run new functions unless revoked).
- **When Supabase cannot be reached** the request is refused, not let through: saves and leads answer
  502 `failed`, and the intake answers `unavailable` without calling the model. If only settling
  fails after a call, the worst case stays counted.
- **Without Supabase,** and with `REPORT_STORE=memory` for local runs and browser tests, the same
  checks run in the server's memory. That is exact on one process but resets on restart, and each
  instance would get its own allowance, so deployments set the Supabase keys.

Limits that remain:

- The per-address limits trust the first `x-forwarded-for` entry. Vercel sets it; a host that passes
  on a forged value lets a visitor dodge the per-address limits, though not the shared budget.
- Settling records what a call really cost, even above its reservation, because the day's total must
  match the bill. The reservation is built to be the most a call can cost, so this needs an estimate
  that undercounts. If it happens, the server logs it and later calls see the true total. The budget
  also stops $0.50 short of the $5 ceiling, so only calls already in flight could pass $5, and only if
  together they cost $0.50 more than they reserved.
- The worst-case estimate assumes the request as it is built today: no paid tools and no fallback model. Changing either means changing the estimate.
- The budget counts this site's calls only. On the free tier Google charges nothing. If
  billing is turned on, the key should also have a spend limit at Google, which is outside this code.

### Saving and leads

| Limit                     | Value                         | When it is hit                                          |
| ------------------------- | ----------------------------- | ------------------------------------------------------- |
| Report saves, per address | 10 a minute, 100 a day        | 429 with Retry-After. The page says when to try again   |
| Lead form, per address    | 3 a minute, 10 a day          | The same                                                |
| Request size              | 32 KB for a report, 4 KB lead | 413                                                     |
| Email, company, role      | 254, 100 and 60 characters    | The field stops accepting text. The server refuses more |
| Hidden form field filled  | Any value                     | 400, nothing stored. People never see the field         |
| No store set up           | No Supabase settings          | The share link and email form are not shown             |
| No email service set up   | No Resend settings            | The form promises no email and says none was sent       |
| Supabase fails on a read  | A shared report is opened     | A page that says the report is not lost, with a retry   |

Both tables have row-level security on and no policies, so the browser-facing keys can read
nothing. Only the server's secret key reaches them. The save and lead limits are counted in Supabase,
as described above; unlike the intake, refused saves and leads do not count against the limit.

## At 10,000 reports a day

Calculation costs almost nothing. The pressure points would be LLM spend, share images and email.
First changes: cache identical descriptions, cache share images at the edge because reports are
immutable, move email to a queue, and replace the $5 cap with a budget tied to lead value.

## Folder structure

```
src/app/                 routes, metadata, global tokens
src/components/ui/       shared, product-agnostic controls
src/components/site/     header, footer, logo
src/components/landing/  landing page sections
src/config/              product name, navigation
src/lib/catalogue/       models, prices and quality tiers
src/lib/engine/          cost engine and its assumptions
src/lib/workload/        form state, validation and saved drafts
src/lib/intake/          intake prompt, output checks, abuse guard, server call
src/lib/reports/         saving, leads, email; Supabase and memory stores
src/lib/limits/          rate limits and the LLM spend cap; Supabase and memory stores
src/lib/server/          request helpers shared by the API routes
src/components/results/  the report, the share link and the email form
supabase/migrations/     the database tables and their access rules
src/components/estimate/ the workload form page
e2e/                     browser tests
src/lib/                 other pure logic, with tests beside it
docs/                    working documents, not required by the brief
```
