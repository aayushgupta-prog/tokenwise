# Requirements checklist

Every requirement in the Round 1 brief. Each item has an ID, an owner and the day it is planned for. A box
is ticked only when it is met now, and a ticked item names its evidence. Drafts and plans stay unticked.

Window: 2026-12-15 to 2026-12-21, 11:59 PM IST. Owner: **B** = build work, **A** = needs the author (real
people, accounts, hours, opinions).

## Day 1 status, audited 2026-12-15

The brief sets no daily tasks. These come from the project's own six-day plan.

| #   | Task                         | Status   | Evidence or what is missing                                                   |
| --- | ---------------------------- | -------- | ----------------------------------------------------------------------------- |
| 1   | Traceable checklist          | Complete | This file, expanded after the audit found gaps                                |
| 2   | Inspect repo and tools       | Complete | Version notes in `ARCHITECTURE.md`. API keys and service accounts not checked |
| 3   | Set architecture             | Complete | `ARCHITECTURE.md`. Most of the system is still marked planned                 |
| 4   | Folder structure             | Complete | `src/` matches the layout in `ARCHITECTURE.md`                                |
| 5   | Design system                | Complete | `src/app/globals.css`, `docs/DESIGN.md`                                       |
| 6   | Landing page                 | Complete | `src/app/page.tsx`. It describes unbuilt features, see the last section       |
| 7   | Responsive shared components | Complete | `src/components/ui`, `src/components/site`. No component tests                |
| 8   | Initial `ARCHITECTURE.md`    | Complete | All five required topics drafted                                              |
| 9   | Initial `BUILD_LOG.md`       | Complete | Day 1 entry complete; the author confirmed the hours on 2026-12-20            |
| 10  | GitHub repo                  | Complete | https://github.com/aayushgupta-prog/tokenwise, public since 2026-12-19        |
| 11  | Meaningful first commit      | Complete | `f9b84ea`                                                                     |

## Product

- [ ] P1 A: Final product name chosen. Naming is part of the test, and an LLM cost product called Tokenwise already exists (Day 1)
- [x] P2 B: Free, with no login (Day 4). Evidence: no account or sign-in anywhere; the email form is optional and comes after the results
- [ ] P3 B: A cold visitor can go from landing page to cost breakdown without help (Day 4). The journey works in a scripted run, but no outside person has tried it
- [ ] P4 B: Good enough to launch on Product Hunt: no dead ends or placeholder features (Day 6). Open: no email is sent, and price-drop alerts are only collected

## 1. Workload input

- [x] W1 B: OpenAI (Day 2). Evidence: `src/lib/catalogue/models.ts`
- [x] W2 B: Anthropic (Day 2). Evidence: same file
- [x] W3 B: Google Gemini (Day 2). Evidence: same file
- [x] W4 B: Mistral (Day 2). Evidence: same file
- [x] W5 B: DeepSeek (Day 2). Evidence: same file
- [x] W6 B: One open-weight model served by a hosted provider (Day 2). Evidence: gpt-oss on Groq, Kimi and GLM on Together
- [x] W7 B: Flagship, mid-tier and smallest model within each provider (Day 2). Evidence: `role` on each model, checked by a test. DeepSeek and Groq offer only two usable models each, so they have no mid-tier. `PRICING_SOURCES.md` says why
- [x] W8 B: Models current in submission week (Day 2, recheck Day 6). Evidence: read from official pages on 2026-12-16
- [x] W9 B: A workload can have several lines (Day 3). Evidence: "Add a line" on `/estimate`, up to 10, each priced by `optimiseWorkload`
- [x] W10 B: Field: current provider and model (Day 3). Evidence: model list grouped by provider in `line-editor.tsx`
- [x] W11 B: Field: requests per month (Day 3). Evidence: same file, checked by `validateDraft`
- [x] W12 B: Fields: average input tokens and output tokens per request (Day 3). Evidence: same file, checked against the context window
- [x] W13 B: Field: task type, one of chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step (Day 3). Evidence: task list from `TASKS`
- [x] W14 B: Field: quality, one of "must stay frontier", "good enough is fine", "cheapest that works" (Day 3). Evidence: `QUALITIES` in `draft.ts`
- [x] W15 B: Field: share of input that is a repeated prefix (Day 3). Evidence: "Repeated input" field
- [x] W16 B: Field: share of requests that can wait up to 24 hours (Day 3). Evidence: "Can wait a day" field
- [x] W17 B: Form state survives a page reload, with a browser test (Day 3, recheck Day 6). Evidence: "keeps the workload after a page reload" in `e2e/workload.spec.ts`, which fails when saving is disabled

## 2. Plain-English intake

- [x] I1 B: Text box for a description in the visitor's own words (Day 3). Evidence: "Describe it" on `/estimate`
- [x] I2 B: An LLM turns it into workload lines, using structured or JSON output (Day 3). Evidence: `src/lib/intake/gemini.ts`, run against the live API on 2026-12-19
- [x] I3 B: Output validated against a schema in code (Day 3). Evidence: `readIntakeOutput` and `validate.test.ts`
- [x] I4 B: Extracted fields can be reviewed and edited before any cost is shown (Day 3). Evidence: lines fill the editable form, and nothing is priced until "Calculate savings". Browser test checks no estimate appears first
- [x] I5 B: Inferred values are marked (Day 3). Evidence: "Our guess" tags until edited, checked in the browser test
- [x] I6 B: Failed call falls back to the manual form with a clear message (Day 3). Evidence: `extract.test.ts` and the "AI call fails" browser test
- [x] I7 B: Timeout falls back the same way (Day 3). Evidence: two timeout tests in `extract.test.ts`, one where the call ignores cancellation
- [x] I8 B: Invalid data falls back the same way (Day 3). Evidence: `validate.test.ts` and the "fails the schema" browser test
- [x] I9 B: The tool works with AI turned off (Day 3). Evidence: the browser tests run with `INTAKE_ENABLED=false`
- [x] I10 B: Costs and recommendations are deterministic code, with no LLM (Days 2 to 4). Evidence: `optimiseWorkload` is a pure function; saving recomputes it on the server ("ignores totals the browser sends" in `service.test.ts`)
- [x] I11 A: Tested with a live key (Day 3). Evidence: eight descriptions on 2026-12-19, recorded in `PROMPTS.md`

## 3. Cost engine

- [x] C1 B: Current monthly cost from published per-token prices (Day 2). Evidence: `src/lib/engine/cost.ts`, checked against hand-worked bills
- [x] C2 B: Downgrade: cheapest models whose tier meets the requirement for that task type (Day 2). Evidence: `optimise.ts` and "model downgrade" tests
- [x] C3 B: Prompt caching, with each provider's real cache pricing, including write costs (Day 2). Evidence: `cost.ts`. Includes write costs, minimum prefix and cache lifetime
- [x] C4 B: Batch pricing on the share that can wait (Day 2). Evidence: `cost.ts` and its batch tests
- [x] C5 B: Routing, with the assumed split stated and justified (Day 2). Evidence: `EASY_SHARE` in `assumptions.ts`, justified in `ARCHITECTURE.md`
- [x] C6 B: Committed capacity at a flat 20% off list price, stated as an assumption (Day 2). Evidence: `committedSaving`, kept out of the optimised bill
- [x] C7 B: Levers are not double-counted (Day 2). Evidence: "lever interaction" tests in `optimise.test.ts`
- [x] C8 B: Lever order shown, with the reason for it (Days 2 and 4). Evidence: the chart lists the levers in order and says each starts from the bill the last one left; "Lever order" in `ARCHITECTURE.md` gives the reasons
- [x] C9 B: Recommendations use quality tiers per task type, each backed by a public source (Day 2). Evidence: `MODEL_TIERS.md`, matched to the code by a test
- [x] C10 B: Every price traces to an official pricing page (Day 2). Evidence: `PRICING_SOURCES.md`. A test matches each model's input and output price

## 4. Results page

- [x] R1 B: Headline current monthly spend, optimised monthly spend and annual savings (Day 4). Evidence: `results-report.tsx`; "shows the full report" browser test
- [x] R2 B: Per line: current model and cost, recommended change, savings, one-sentence reason (Day 4). Evidence: `line-result-card.tsx`, reason from `explainLine`
- [x] R3 B: Top three model options per line: price, quality tier, trade-off (Day 4). Evidence: the options table in `line-result-card.tsx`, checked in the browser test
- [x] R4 B: Chart of what downgrade, caching, batch and routing each contribute (Day 4). Evidence: `lever-chart.tsx`, a list of six rows checked in the browser test
- [x] R5 B: Savings over $1,000 a month: Meterline shown prominently, call offered (Day 4). Evidence: the Meterline panel in `results-report.tsx`; the request is stored as a lead
- [x] R6 B: Savings under $50 a month, or already efficient: says so and invents nothing (Day 4). Evidence: the `low` band panel in `results-report.tsx`, which states the exact figure
- [x] R7 B: In that case, a "tell me when prices drop for my stack" signup (Day 4). Evidence: the low-band form stores a `price-alert` lead. Sending the alerts is not built
- [x] R8 B: Polished enough to screenshot and share (Day 4). Evidence: `docs/screenshots`; the author approved the design on 2026-12-18

## 5. Leads, storage and abuse protection

- [x] L1 B: Email asked for only after results are shown (Day 4). Evidence: "asks for an email only once the results are shown" in `e2e/report.spec.ts`
- [x] L2 B: Optional company name, role and monthly LLM spend band (Day 4). Evidence: `keep-report.tsx`; "takes the optional fields as optional" in `service.test.ts`
- [x] L3 A: Stored in a real backend (Day 4). Evidence: `supabase-store.ts` and both migrations, live since 2026-12-18 with one real report and one real lead
- [ ] L4 A: Transactional email with a link to the report, sent for real (Day 4). Built and tested with a stub: `email.ts`. Waiting on a Resend account and a verified sending domain
- [x] L5 B: Per-IP rate limit on the lead form (Day 4). Evidence: 3 a minute and 10 a day, counted in Supabase. The same database function let exactly 3 of 20 simultaneous requests through in a live check
- [x] L6 B: Per-IP rate limit on the LLM endpoint (Day 3). Evidence: 3 a minute and 20 a day, counted in Supabase by the same function
- [x] L7 B: Maximum input length on both (Days 3 and 4). Evidence: intake 2,000 characters; lead fields 254, 100 and 60 characters and a 4 KB body, each checked in the browser and on the server ("refuses a long company" in `service.test.ts`)
- [x] L8 B: A visitor cannot run up more than $5 a day on the LLM key (Day 3). Evidence: `guard.ts` and `20261219000000_durable_limits.sql`. The budget stops at $4.50 and the database at $5. The Gemini key is meant to stay on the free tier, where nothing is charged
- [x] L9 B: Abuse choices documented, including what happens when the cap is hit (Day 3). Evidence: "Abuse protection" in `ARCHITECTURE.md`

## 6. Shareable result URL

- [x] S1 B: Unique public URL per report (Day 4). Evidence: `/r/<id>`, read back from Supabase on 2026-12-19. Public on the live site since the same day
- [x] S2 B: Email and company name stripped from the public version, with a test (Day 4). Evidence: leads are a separate table the page never reads; "keeps email and company out of the public report" in `service.test.ts` and the page HTML check in `e2e/report.spec.ts`
- [x] S3 B: Models, volumes and savings shown (Day 4). Evidence: the shared page renders the same report as the estimate page
- [x] S4 B: Dynamic Open Graph image with the savings figure (Day 4). Evidence: `src/app/r/[id]/opengraph-image.tsx`; the browser test fetches it as a PNG
- [x] S5 B: X card tags (Day 4). Evidence: `summary_large_image` and a `twitter-image` route, checked in the browser test
- [x] S6 B: Designed as a growth loop: a reader of a shared report can start their own (Day 4). Evidence: "What would your bill be?" panel; the browser test follows it to `/estimate`

## Constraints

- [x] K1 B: Allowed framework, justified. Evidence: Next.js, "Why this stack" in `ARCHITECTURE.md`
- [x] K2 B: TypeScript. Evidence: `strict` in `tsconfig.json`
- [x] K3 B: No website builder or prebuilt dashboard template. Evidence: hand-written components in `src/components`
- [x] K4 B: Lighthouse mobile on the **deployed** URL: performance 85+, accessibility 90+, best practices 90+ (Day 6). Evidence: Lighthouse 13.9.0 gave 100 for all three on `/`, `/estimate` and a shared report on 2026-12-19
- [x] K5 B: No secrets in the repo or client bundle (Days 3, 5 and 6). Evidence: the full Git history was searched on 2026-12-20 and held no key; `secrets.test.ts` and `secrets.spec.ts`
- [x] K6 B: LLM calls go through the server (Day 3). Evidence: `/api/intake`. A search of the built client bundle found no key, endpoint or prompt text
- [ ] K7 B: No private dependencies or closed-source libraries (Day 6). No private packages. GSAP is free and its source is readable, but its licence is not open source

## Submission

- [ ] D1 A: Public GitHub repo containing every required file. The repo is public and every file is there. The README still needs the demo video link, and `CUSTOMER_CONVERSATIONS.md` has no interviews
- [x] D2 A: Live URL that anyone can open (Day 6). Evidence: https://tokenwise-iota.vercel.app, opened in a clean browser on 2026-12-19
- [ ] D3 A: Google Form submitted before the deadline (Day 6)

## Required files at the repo root

### `README.md` (Day 6)

- [x] F1 B: 2 to 3 sentences on what it is and who it is for. Evidence: the opening of `README.md`
- [x] F2 B: 3 or more screenshots. Evidence: `docs/screenshots`
- [ ] F3 A: Demo video link. Not recorded yet
- [x] F4 B: Quick start: install, run locally, deploy, environment variables. Evidence: "Quick start", "Configuration" and "Deploy" in `README.md`
- [x] F5 B: "Decisions" section with 5 trade-offs and why. Evidence: "Decisions" in `README.md`
- [x] F6 B: Link to the deployed URL. Evidence: top of `README.md`

### `ARCHITECTURE.md` (drafted Day 1, finished as built)

- [x] F7 B: System diagram in Mermaid or ASCII. Evidence: "System" in `ARCHITECTURE.md`
- [x] F8 B: Data flow from plain-English input to final report. Evidence: "Data flow" in `ARCHITECTURE.md`
- [x] F9 B: Why this stack. Evidence: "Why this stack" in `ARCHITECTURE.md`
- [x] F10 B: How LLM cost and latency stay bounded. Evidence: "Bounding LLM cost and latency" in `ARCHITECTURE.md`
- [x] F11 B: What changes at 10,000 reports a day. Evidence: "At 10,000 reports a day" in `ARCHITECTURE.md`

### `BUILD_LOG.md` (daily)

- [x] F12 A: One entry for each of the 6 days in the exact format, with real hours. A day off gets an entry with 0 hours and a reason. Evidence: six entries in `BUILD_LOG.md`; the hours are the author's own approximate figures
- [x] F13 B: Entries match the git history. Evidence: the shipped work was compared with `git log` on 2026-12-20, and the author confirmed the hours
- [x] F14 B: Assumptions recorded as they are made. Evidence: "Assumptions made today" in `BUILD_LOG.md`, and "Assumptions" in `ARCHITECTURE.md`

### `RETRO.md` (Day 6, 150 to 400 words per answer)

- [x] F15 A: Hardest bug: what was suspected, tried and worked. Evidence: answer 1 in `RETRO.md`
- [x] F16 A: A decision reversed, and what changed. Evidence: answer 2 in `RETRO.md`
- [x] F17 A: How the intake prompt evolved, with one input that broke an early version and the fix. Evidence: answer 3 in `RETRO.md`
- [x] F18 A: AI coding tools: which, for what, what was not trusted, and one mistake caught. Evidence: answer 4 in `RETRO.md`
- [x] F19 A: Self-rating 1 to 10 on discipline, code quality, design sense, problem-solving and product thinking, one sentence each. Evidence: answer 5 in `RETRO.md`

### `TESTS.md` (Day 5)

- [x] F20 B: Every automated test listed: file, what it covers, how to run it. Evidence: `TESTS.md` names every file
- [x] F21 B: 8 or more tests in total, all passing for a reviewer. Evidence: 490 unit tests and 42 browser tests, all passing on 2026-12-20
- [x] F22 B: 5 or more on the cost engine, one proving levers are not double-counted. Evidence: `src/lib/engine/*.test.ts`
- [x] F23 B: 2 or more on validating LLM output. Evidence: 14 tests in `src/lib/intake/validate.test.ts`

### `.github/workflows/ci.yml` (Day 5)

- [x] F24 B: Lint, type-check and tests on every push to main. Evidence: `.github/workflows/ci.yml`. The first run passed on GitHub on 2026-12-19
- [ ] F25 B: Latest commit is green

### `PRICING_SOURCES.md` (Day 2)

- [x] F26 B: Every price in the engine, with official URL and date checked, in the exact format. Evidence: `PRICING_SOURCES.md`
- [x] F27 B: Cache write and read prices in the same format. Evidence: same file

### `MODEL_TIERS.md` (Day 2)

- [x] F28 B: Tiers per task type, with a source for each placement. Evidence: `MODEL_TIERS.md`
- [x] F29 B: Notes on where judgement was used. Evidence: paragraphs marked "Judgement" in the same file

### `PROMPTS.md` (Day 3)

- [x] F30 B: Full prompts and output schema. Evidence: `PROMPTS.md`, matched to the code by a test
- [x] F31 B: Why they are written that way, and what was tried and did not work. Evidence: "Why it is written this way" and "What broke on real descriptions" in `PROMPTS.md`

### `GTM.md` (Day 5, 300 to 700 words)

- [x] F32 B: Exact target user: a job title at a company stage. Evidence: `GTM.md`
- [x] F33 B: The moment they need it: what just happened and what they search for. Evidence: `GTM.md`
- [x] F34 B: Where they spend time: specific communities, newsletters, Discord servers, X lists. Evidence: `GTM.md`
- [x] F35 B: First 100 users in 30 days with no paid budget. Evidence: `GTM.md`
- [x] F36 B: One channel only Meterline could use. Evidence: `GTM.md`
- [x] F37 B: What good week-1 numbers look like. Evidence: `GTM.md`

### `UNIT_ECONOMICS.md` (Day 5, 300 to 700 words)

- [x] F38 B: What a converted customer is worth, with margin and contract size assumptions. Evidence: `UNIT_ECONOMICS.md`
- [x] F39 B: Acquisition cost for each channel in `GTM.md` Evidence: `UNIT_ECONOMICS.md`
- [x] F40 B: Conversion rates needed from report to call to paying customer. Evidence: `UNIT_ECONOMICS.md`
- [x] F41 B: What must be true for $1M ARR in 18 months. Evidence: `UNIT_ECONOMICS.md`
- [x] F42 B: The math is shown. Evidence: `UNIT_ECONOMICS.md`

### `CUSTOMER_CONVERSATIONS.md` (Day 5, 150 to 300 words each)

- [ ] F43 A: Three **real** conversations of 10 to 15 minutes with people who pay for LLM APIs. Not done. `CUSTOMER_CONVERSATIONS.md` says so and records the outreach instead
- [ ] F44 A: Each gives name or initials, role, company stage and approximate monthly LLM spend. Not done. `CUSTOMER_CONVERSATIONS.md` says so and records the outreach instead
- [ ] F45 A: Each has 3 or more direct quotes. Not done. `CUSTOMER_CONVERSATIONS.md` says so and records the outreach instead
- [ ] F46 A: Each gives the most surprising thing said and what it changed in the product. Not done. `CUSTOMER_CONVERSATIONS.md` says so and records the outreach instead

### `LANDING_COPY.md` (Day 6)

- [x] F47 B: Headline of 10 words or fewer, subheadline of 25 or fewer. Evidence: `LANDING_COPY.md`
- [x] F48 B: Primary CTA copy. Evidence: `LANDING_COPY.md`
- [x] F49 B: Social proof block, labelled as mocked if it is. Evidence: `LANDING_COPY.md`
- [x] F50 B: FAQ with 5 questions, including "Is my data stored?" and "How accurate is this?" Evidence: `LANDING_COPY.md`

### `METRICS.md` (Day 6, 200 to 500 words)

- [x] F51 B: North Star metric and why. Not daily active users. Evidence: `METRICS.md`
- [x] F52 B: 3 input metrics that drive it. Evidence: `METRICS.md`
- [x] F53 B: What to instrument first. Evidence: `METRICS.md`
- [x] F54 B: What number would change the direction. Evidence: `METRICS.md`

## Git history

- [x] G1 B: Commits on 5 or more distinct calendar days in the window. 5 of 5: `git log --pretty=format:"%ad" --date=short | sort -u | wc -l`
- [ ] G2 B: Conventional Commits with meaningful messages, kept up to the last commit
- [ ] G3 B: Commit each piece when it is finished, not in batches. Day 1 was committed in batches

## Bonus (only after the MVP works end to end)

- [ ] B1 B: Live spot-check: one real prompt, current and recommended answers side by side, tightly capped
- [ ] B2 B: Usage import from an OpenAI or Anthropic CSV
- [ ] B3 B: Price-change alerts that re-run saved reports
- [ ] B4 B: Embeddable widget
- [ ] B5 B: Launch post

## Landing page claims to verify before launch

The page describes the finished product. Each claim must be true before deployment.

- [x] V1 B: Every price is linked to its source. Evidence: the landing page links each provider's official price page and claims no more than that. `PRICING_SOURCES.md` has the page and date for every price
- [x] V2 B: Inferred fields are marked and editable before pricing. Evidence: the "marks guessed values" browser test
- [x] V3 B: The manual form works when the AI does not. Evidence: the fallback browser tests
- [x] V4 B: Meterline's discount is kept out of the headline savings. Evidence: `committedSaving` is separate, and the report says it is "kept out of every figure above"
- [x] V5 B: Nothing the visitor enters is stored until a report is saved; the public link hides email and company name. Evidence: the intake route stores only a hashed address and the call's cost; `service.test.ts`
- [x] V6 B: Provider keys and prompts are never requested (revisit if B1 ships). Evidence: no such field in `line-editor.tsx`; B1 was not built
- [x] V7 B: The report preview is replaced by, or checked against, real engine output. Evidence: it uses labelled made-up figures, and `report-example.test.ts` checks its totals and the engine's routing rule
- [x] V8 B: The main button leads to the full cost report, not only the token meter. Evidence: it opens `/estimate`, which shows the full report; run on the live site on 2026-12-20
