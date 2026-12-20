# Build log

## Day 1 — 2026-12-15

**Hours worked:** 2 (approximate)

**Shipped today:** Requirements checklist, architecture draft, design tokens, shared components, and a responsive landing page with a working token meter. Rebuilt the page the same evening with a dark identity, a wall of requests that shows repetition, and a report preview with made-up, labelled figures. 19 unit tests cover the token arithmetic, the wall layout and the preview totals.

**Learned:** Showing the repeated part of a prompt explains wasted spend faster than a number does. The page was rebuilt around that idea the same evening.

**Stuck on:** No major blocker was recorded.

**Tomorrow:** Model catalogue with sourced prices, quality tiers per task, and the cost engine with a test that proves levers are not counted twice.

Assumptions made today:

- Meterline's 20% is applied to the bill left after the other levers and shown separately from the headline savings.
- Routing is considered only for lines that keep their current model.

Facts recorded during the build:

- Axe flagged the intake example because `dt` and `dd` sat one `div` too deep inside the `dl`. Fixed.
- TypeScript is pinned to 6.0 and ESLint to 9.39, because `eslint-config-next` does not support TypeScript 7 and some of its plugins do not accept ESLint 10.
- An LLM cost product called Tokenwise already exists, so the name is undecided.
- Not done on Day 1: the GitHub repo. Nothing has been pushed.

## Day 2 — 2026-12-16

**Hours worked:** 2 (approximate)

**Shipped today:** A catalogue of 32 models from seven providers, with prices read from official pages. Quality tiers for six task types, each from one public benchmark. The cost engine, covering downgrade, routing, caching, batch and committed capacity. Tests prove that savings are counted once and that the documents match the code.

**Learned:** A provider's own pages can disagree: Mistral's pricing page and API docs gave different prices. Each price therefore needs its source and date recorded beside it.

**Stuck on:** No major blocker was recorded.

**Tomorrow:** The workload form, saved across reloads, and the plain-English intake with validation, limits and a manual fallback.

Assumptions made today: listed in `ARCHITECTURE.md`, `PRICING_SOURCES.md` and `MODEL_TIERS.md`.

Facts recorded during the build:

- Mistral's pricing page and API docs give different prices for Mistral Large. The engine uses the docs, which name the exact model.
- Gemini 3.8 and 3.6 Flash are left out because their prices double on 2027-01-01.
- Some models have no public score for a task, so the engine never recommends them there.
- The first version of the engine suggested changing provider for a model at the same price. It now stays with the current provider when the cost is within 5%.

## Day 3 — 2026-12-17

**Hours worked:** 3.5 (approximate). Extra time went into Supabase setup and frontend improvements. The app was connected to Supabase on Day 4.

**Shipped today:** The `/estimate` page: a workload form with any number of lines, saved in the browser and restored after a reload. A plain-English box that asks Claude to fill in the form, checks the answer with Zod, and marks every value it guessed. Every failure, including the AI being off, falls back to the manual form with a message. The intake route has a length limit, per-address limits and a daily budget that reserves each call's worst-case cost first. 38 unit tests cover the intake and 12 browser tests cover the form on desktop and phone. Later the same evening: a landing page redesign, and the first results view, built from the cost engine's own output.

**Learned:** An AI feature needs a path that works without it. Every intake failure had to lead back to a form that gives the same report.

**Stuck on:** No major blocker was recorded. One gap: with no API key yet, the intake could not be tried on the live API.

**Tomorrow:** The full results page, the lead form with Supabase and Resend, the shared public report with its preview image, and moving the intake limits to the shared store.

Assumptions made today: listed in `PROMPTS.md` (rules of thumb in the prompt, the default model) and `ARCHITECTURE.md` (limits and budget).

Facts recorded during the build:

- OpenAI, Google, DeepSeek, Groq and Together cache automatically. Anthropic and Mistral need the request to ask. The form uses this to decide whether caching is already in the bill. Sources are in `PRICING_SOURCES.md`.
- The SDK's `messages.parse()` throws on malformed JSON and loses the token usage, which the spend cap needs. The route uses `messages.create()` with the same output format instead.
- On Claude Opus 5.5 one intake call can cost at most about $0.12, so a $4.50 budget always allows at least 36 calls a day.
- Playwright's cached browsers did not match the installed version, so the browser tests use the installed Chrome instead of downloading new ones.
- Next.js adds its own `role="alert"` element for route announcements, so tests look for the form's alert inside `main`.
- Not done on Day 3: a live call to the API, because there is no key yet. The limits are kept in server memory, which holds for one server instance only.

## Day 4 — 2026-12-18

**Hours worked:** 2 (approximate), mainly outreach and commits

**Shipped today:** Saving and sharing. Under the results, a share link and one email form, worded by the saving: a call request with Meterline above $1,000 a month, a price-drop signup under $50, and the report by email in between. The server recomputes every saved report from its lines, keeps email, company and role in a separate leads table, and limits saves and leads per address. Each report has a public page at `/r/<id>` with a generated share image, X card tags and a link to start an estimate of one's own. The Supabase tables and the Resend sender are written. Supabase was connected later the same day (below). Resend is not configured, because the project has no sending domain, so the page says no email is sent. The same day also brought a quieter redesign of the landing page, workspace and results, then the landing page's scroll motion and Three.js hero (see `docs/DESIGN.md`). 29 new unit tests and 10 new browser tests with the feature; at the end of the day, after the rate-limit work below, 447 unit tests and 34 browser tests in all.

**Learned:** A limit kept in a server's memory is not a real limit, because a restart resets it. Limits and spend had to move into the database.

**Stuck on:** No major blocker was recorded. One thing could not be finished: real email, which needs a sending domain.

**Tomorrow:** From the plan committed on Day 1: TESTS.md, the CI workflow, GTM, unit economics and the customer conversations. Still open from Day 4: email, which waits on a sending domain, and the settlement gap noted below.

Facts recorded during the build:

- Next.js loads a module once for API routes and again for pages, so an in-memory store kept at module level was empty on the public page. It is now kept once per process.
- Without `SITE_URL`, a hard-coded fallback address sent share-image links to the wrong port. The layout now sets `metadataBase` only when `SITE_URL` is set and otherwise leaves it to Next.js, which uses the server's port locally and the project address on Vercel.
- The share image renderer needs `display: flex` on any element with more than one child and treats a React fragment as a row, so text is passed as single strings and the bars sit in an explicit column.
- Not done on Day 4: a real email. Price-drop alerts are collected but nothing sends them yet.
- Supabase was connected on 2026-12-18. A real report save and a real lead were written and read back; the public page showed none of the lead's details.
- An audit found every rate limit and the $5 daily LLM cap counted in each server process's memory: a restart reset them, and each extra instance got its own allowance. They now live in Supabase (`20261219000000_durable_limits.sql`), each check one atomic database function, refusing requests when the database cannot be reached. The database also refuses any day over $5, whatever the server asks for.
- PGlite, Postgres compiled to WebAssembly, runs the real migrations in the unit tests. It serves one connection, so the race was also checked live: 20 simultaneous requests against Supabase on a 3-a-minute limit let exactly 3 through.
- A live test of the spend cap against Supabase, on test dates in 2000 with a stubbed model and no paid call, passed 10 of 10 checks: simultaneous reservations stopped exactly at $4.50, a $100 request stopped at $5.00, and failed calls and a failed settlement kept their full reservation. Every test row was deleted and today's spend was unchanged.
- That test also showed a gap: settling does not check the cap, so a call that cost more than its reservation would lift the day above it. The reservation is built as an upper bound, so this needs an estimate that undercounts. Not fixed on Day 4.
- A new browser test used up the 3-a-minute lead limit that the other tests share, because every test comes from the same local address. It now uses an address of its own; the limit itself was working.

## Day 5 — 2026-12-19

**Hours worked:** 2 (approximate), mainly outreach and commits

**Shipped today:** An audit of the whole submission against the brief, then the fixes it called for. A CI workflow for lint, types, tests and build. A daily LLM budget that always stops $0.50 short of $5, with a log entry if a call ever costs more than it reserved. New agentic scores, because the benchmark changed version. First drafts of GTM, unit economics, landing copy and metrics. Screenshots, a Decisions section and deploy steps in the README. Every test file listed by name in TESTS.md.

**Learned:** Testing on the live API finds faults that stubbed tests cannot. The first live run of the intake turned up three.

**Stuck on:** Access, not code. The Anthropic API needs prepaid credit, so the intake moved to Gemini, and Google refused the free tier to the first key's project. Vercel could not link to the GitHub repo at first. All three were solved the same day.

**Tomorrow:** From the plan committed on Day 1: finish the README and RETRO, record the demo, and submit. Still open: the customer conversations and email.

Assumptions made today: the business figures in `UNIT_ECONOMICS.md`, `GTM.md` and `METRICS.md`. No customer conversation has tested them.

Facts recorded during the build:

- All 32 models' input and output prices were read again on the official pages and had not changed.
- AutomationBench-AA moved from version 1.0.6 to 1.5 after Day 2. With the same cut-offs, GPT-6.2 Sol fell from frontier to strong for agentic work, and Claude Sonnet 5.5 and Mistral Large 4 fell from strong to basic.
- Correction to Day 3: an intake call can reserve up to $0.14, not $0.12, when the description uses characters that take three bytes. The budget therefore allows at least 31 calls a day, not 36.
- The settlement gap from Day 4 needed no database change. Recording the true cost is right, so the fix was room below the ceiling and a log entry.
- The intake moved from Claude to Google Gemini, because the Anthropic API needs prepaid credit. One `fetch` call replaced the Anthropic SDK, and the prompt did not change.
- Google's terms shaped that change. Free-tier text may be read by people and used to improve Google's products, so the form now says so. The free tier may not serve visitors in the European Economic Area, Switzerland or the United Kingdom, so the helper is off there.
- The first live run of the intake found three faults. "900 output tokens" came back as 9,000 and was shown as stated, the prompt contradicted itself on chats and requests, and Gemini 4 Hydrogen often passed the 25-second limit. All three are fixed, and `PROMPTS.md` has the details.
- Google refused the free tier to the first key's project. A new key worked.
- The repo went public on GitHub, and the first CI run passed. The site went live on Vercel at https://tokenwise-iota.vercel.app.
- Every main feature was tried on the live site: manual entry, the Gemini intake, saving, sharing and the lead form. The fourth lead request in a minute was refused, and a faked address did not get round the limit. This added one report and one lead, both marked as tests.
- The first version was deployed from the command line, because Vercel could not link to the GitHub repo at first. It is linked now, so a push to `main` deploys the site.
- Not done on Day 5: a real email and the three customer conversations.

## Day 6 — 2026-12-20

**Hours worked:** 2 (approximate), mainly outreach and commits

**Shipped today:** A last audit of the live site and every document against the brief, and fixes for what it found. A share image and X card for the landing and estimate pages, which had none. An error page for when the database cannot be reached. An honest message for small but wasteful bills. Corrected examples on the landing page. A record of the customer outreach, which says plainly that the three interviews did not happen.

**Learned:** When you work in the right direction, stay willing to learn, and are open to changing things at the last moment, building becomes much more enjoyable.

**Stuck on:** No major blocker was recorded.

**Tomorrow:** Deadline day. Record the demo and submit.

Facts recorded during the build:

- A bill of $45 a month on GPT-4o was called "already efficient", although $42.50 of it could be saved. The message looked only at the size of the saving. It now also checks the share.
- The landing page's sample report counted a routing saving on a line that must stay on a frontier model. The engine never does that, so the sample was wrong. A test now holds it to the rule.
- The landing page's intake example showed "40,000 requests" as stated for "40k chats". The real intake treats chats and requests as different things, so the example now shows what the live intake returned for its sentence.
- The app had no error page of its own, so a saved report opened during a database outage would have shown the framework's bare one. The new page was checked locally with an unreachable database address.
- Printing a report could leave the line cards blank, because they wait to be scrolled to.
- The full journey was run on the live site before these fixes, with one live Gemini call and one simulated AI failure: all 18 checks passed. It added one report, named as a test, and no lead.
- Ten LinkedIn messages were sent in all, and one reply is recorded. See `CUSTOMER_CONVERSATIONS.md`.
- Not done: the three customer interviews, a real email and the demo video.
