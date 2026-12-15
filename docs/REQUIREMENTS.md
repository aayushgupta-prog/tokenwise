# Requirements checklist

Every requirement in the Round 1 brief, with where it is met. A box is ticked only when there is
evidence in the repo or on the deployed URL. Window: 2026-12-15 to 2026-12-21, 11:59 PM IST.

Owner: **B** = build work, **A** = needs the author (real people, accounts, hours, opinions).

## 1. Workload input

- [ ] B Six or more providers: OpenAI, Anthropic, Google, Mistral, DeepSeek, one hosted open-weight (Day 2)
- [ ] B Flagship, mid-tier and smallest model for each provider, current in submission week (Day 2, recheck Day 6)
- [ ] B Several workload lines (Day 3)
- [ ] B Per line: provider and model, requests a month, average input and output tokens, task type, quality requirement, repeated-prefix share, can-wait share (Day 3)
- [ ] B Task types: chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic (Day 2)
- [ ] B Quality: "must stay frontier", "good enough is fine", "cheapest that works" (Day 2)
- [ ] B Form state survives a reload, covered by a Playwright check (Day 3, recheck Day 6)

## 2. Plain-English intake

- [ ] B Text box turned into structured lines by an LLM, server side only (Day 3)
- [ ] B JSON output validated against a Zod schema (Day 3)
- [ ] B Review and edit before any cost is shown; inferred values marked (Day 3)
- [ ] B Failure, timeout and invalid data fall back to the manual form with a clear message (Day 3)
- [ ] B Works with AI turned off (Day 3)
- [ ] A Tested against a live key (Day 3)
- [ ] B AI used nowhere else: engine and recommendations are deterministic (Days 2 to 4)

## 3. Cost engine

- [ ] B Current monthly cost from published prices (Day 2)
- [ ] B Downgrade, caching, batch, routing, committed capacity (Day 2)
- [ ] B Each provider's real cache pricing, including write costs (Day 2)
- [ ] B Routing split stated and justified (Day 2)
- [ ] B Flat 20% Meterline discount, stated as an assumption (Day 2)
- [ ] B No double counting; lever order shown and explained in the UI (Days 2 and 4)
- [ ] B Every recommendation has a defensible, sourced quality tier (Day 2)

## 4. Results page

- [ ] B Headline current spend, optimised spend, annual savings (Day 4)
- [ ] B Per line: current, recommended change, savings, one-sentence reason (Day 4)
- [ ] B Top three model options per line: price, tier, trade-off (Day 4)
- [ ] B Chart of lever contributions: downgrade, caching, batch, routing (Day 4)
- [ ] B Over $1,000 a month: Meterline surfaced prominently, call offered (Day 4)
- [ ] B Under $50 a month or already efficient: says so, offers price-drop signup (Day 4)

## 5. Leads, storage, abuse protection

- [ ] B Email asked only after results; optional company, role, spend band (Day 4)
- [ ] A Real backend (Supabase) project created (Day 4)
- [ ] A Transactional email with report link (Resend) sent for real (Day 4)
- [ ] B Per-IP rate limit on lead form and LLM endpoint (Days 3 and 4)
- [ ] B Maximum input length (Day 3)
- [ ] B Hard $5 a day LLM spend cap, documented, including what happens when it is hit (Day 3)

## 6. Shareable result URL

- [ ] B Unique public URL per report (Day 4)
- [ ] B Email and company stripped; models, volumes, savings shown; covered by a test (Day 4)
- [ ] B Dynamic Open Graph image with the savings figure, plus X card tags (Day 4)
- [ ] B Designed as a growth loop (Day 4)

## Constraints

- [x] B Framework justified in `ARCHITECTURE.md`
- [x] B TypeScript, strict mode (`tsconfig.json`)
- [x] B No website builder or dashboard template
- [ ] B Lighthouse mobile on the **deployed** URL: performance 85+, accessibility 90+, best practices 90+ (Day 6)
- [ ] B No secrets in repo or client bundle (checked Days 3, 5, 6)
- [ ] B No private or closed-source dependencies (Day 6 audit)

## Submission

- [ ] A Public GitHub repo
- [ ] A Deployed URL that opens for anyone
- [ ] A Google Form submitted before the deadline

## Required files at the repo root

- [ ] `README.md`: 2 to 3 sentence summary, 3+ screenshots, demo video link, quick start (install, run, deploy, env vars), 5 trade-offs under "Decisions", deployed URL
- [ ] `ARCHITECTURE.md`: diagram, data flow, stack reasons, bounded LLM cost and latency, 10,000 reports a day. Drafted Day 1, finish as built
- [ ] `BUILD_LOG.md`: exact format, one entry for each of 6 days, matches git history
- [ ] `RETRO.md`: 5 answers, 150 to 400 words each, AI use disclosed (A)
- [ ] `TESTS.md`: every test; 8+ total, 5+ engine including no double counting, 2+ LLM output validation
- [ ] `.github/workflows/ci.yml`: lint, type-check, tests on push to main; latest commit green
- [ ] `PRICING_SOURCES.md`: every price, official URL, date checked, exact format
- [ ] `MODEL_TIERS.md`: tiers per task, source per placement, judgment calls noted
- [ ] `PROMPTS.md`: full prompts, output schema, reasons, what did not work
- [ ] `GTM.md`: 300 to 700 words
- [ ] `UNIT_ECONOMICS.md`: 300 to 700 words, shows the math
- [ ] `CUSTOMER_CONVERSATIONS.md`: three **real** conversations, 150 to 300 words each, 3+ direct quotes each (A)
- [ ] `LANDING_COPY.md`: headline 10 words or fewer, subheadline 25 or fewer, CTA, social proof labelled as mocked, 5 FAQs
- [ ] `METRICS.md`: 200 to 500 words, North Star, 3 input metrics, not daily active users

## Git history

- [ ] Commits on 5+ distinct calendar days: `git log --pretty=format:"%ad" --date=short | sort -u | wc -l`
- [ ] Conventional Commits with meaningful messages

## Landing page claims to verify before launch

The Day 1 page describes the finished product. Each claim must be true before deployment.

- [ ] Every price is linked to its source
- [ ] Inferred fields are marked and editable before pricing
- [ ] The manual form works when the AI does not
- [ ] Meterline's discount is kept out of the headline savings
- [ ] Nothing is stored until a report is saved; the public link hides email and company name
- [ ] Provider keys and prompts are never requested (revisit if the live spot-check bonus ships)
- [ ] The report preview is replaced by, or checked against, real engine output
- [ ] The main button leads to the full cost report, not only the token meter
