# Architecture

Status: the catalogue and cost engine are built (Day 2). Parts marked **planned** are not built yet. This file is updated as they land.

## System

```mermaid
flowchart LR
  visitor([Visitor]) --> landing[Landing page<br/>token meter]
  landing --> form[Workload form<br/>planned]
  form -- description --> intake[Intake route<br/>planned]
  intake -- guarded call --> llm[(LLM provider)]
  llm -- JSON --> schema{Zod schema}
  schema -- valid --> review[Review and edit<br/>inferred fields marked]
  schema -- invalid, slow or capped --> form
  form --> review
  review --> engine[Cost engine<br/>pure TypeScript]
  catalogue[(Model catalogue<br/>prices, tiers, sources)] --> engine
  engine --> results[Results page<br/>planned]
  results -- save --> api[Report route<br/>planned]
  api --> db[(Supabase)]
  api --> mail[Resend email]
  db -- public fields only --> share[Public report + OG image<br/>planned]
```

## Data flow: from a sentence to a report

1. The visitor describes their workload, or fills in the form directly.
2. The intake route checks input length, the per-IP limit and the daily spend cap, then calls the LLM.
3. The reply is parsed with the same Zod schema the form uses. Anything that fails goes to the manual
   form with a message. Model output is treated as untrusted input.
4. The visitor reviews every field. Inferred values are marked. No cost is calculated before this.
5. The engine, a pure function of workload and catalogue, returns costs, lever savings and reasons.
6. Saving stores the workload, the result and the catalogue version. The server recomputes the result
   instead of trusting totals sent by the browser.
7. The public page reads only non-personal columns. Email and company live in a separate leads table.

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
- **Zod (planned).** One schema for the form, the LLM output and the API.
- **Supabase (planned).** Postgres with row-level security, so the split between public reports and
  private leads is enforced by the database as well as by code.
- **Vitest now, Playwright later.** The engine is pure, so most risk is covered by fast unit tests.

Version notes: TypeScript is pinned to 6.0 and ESLint to 9.39. `eslint-config-next` 16.5 does not
support TypeScript 7, and several of its plugins do not yet accept ESLint 10.

## Bounding LLM cost and latency (planned for Day 3)

- The LLM is called in one place, once per submission, with capped input and output length.
- A hard timeout, then the manual form. No automatic retry loops.
- Per-IP rate limit, plus a shared daily budget. The worst-case cost of a call is reserved
  **before** it is made, so parallel requests cannot overshoot $5. If the budget store is unreachable,
  the route refuses the call and the form still works.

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
src/lib/                 other pure logic, with tests beside it
docs/                    working documents, not required by the brief
```
