# Build log

## Day 1 — 2026-12-15

**Hours worked:** 1

**Shipped today:** Requirements checklist, architecture draft, design tokens, shared components, and a responsive landing page with a working token meter. Rebuilt the page the same evening with a dark identity, a wall of requests that shows repetition, and a report preview with made-up, labelled figures. 19 unit tests cover the token arithmetic, the wall layout and the preview totals.

**Learned:** _to be written by the author_

**Stuck on:** _to be written by the author_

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

**Hours worked:** _to be filled in by the author_

**Shipped today:** A catalogue of 32 models from seven providers, with prices read from official pages. Quality tiers for six task types, each from one public benchmark. The cost engine, covering downgrade, routing, caching, batch and committed capacity. Tests prove that savings are counted once and that the documents match the code.

**Learned:** _to be written by the author_

**Stuck on:** _to be written by the author_

**Tomorrow:** The workload form, saved across reloads, and the plain-English intake with validation, limits and a manual fallback.

Assumptions made today: listed in `ARCHITECTURE.md`, `PRICING_SOURCES.md` and `MODEL_TIERS.md`.

Facts recorded during the build:

- Mistral's pricing page and API docs give different prices for Mistral Large. The engine uses the docs, which name the exact model.
- Gemini 3.8 and 3.6 Flash are left out because their prices double on 2027-01-01.
- Some models have no public score for a task, so the engine never recommends them there.
- The first version of the engine suggested changing provider for a model at the same price. It now stays with the current provider when the cost is within 5%.

## Day 3 — 2026-12-17

**Hours worked:** _to be filled in by the author_

**Shipped today:** The `/estimate` page: a workload form with any number of lines, saved in the browser and restored after a reload. A plain-English box that asks Claude to fill in the form, checks the answer with Zod, and marks every value it guessed. Every failure, including the AI being off, falls back to the manual form with a message. The intake route has a length limit, per-address limits and a daily budget that reserves each call's worst-case cost first. 38 unit tests cover the intake and 12 browser tests cover the form on desktop and phone.

**Learned:** _to be written by the author_

**Stuck on:** _to be written by the author_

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

**Hours worked:** _to be filled in by the author_

**Shipped today:** Saving and sharing. Under the results, a share link and one email form, worded by the saving: a call request with Meterline above $1,000 a month, a price-drop signup under $50, and the report by email in between. The server recomputes every saved report from its lines, keeps email, company and role in a separate leads table, and limits saves and leads per address. Each report has a public page at `/r/<id>` with a generated share image, X card tags and a link to start an estimate of one's own. The Supabase tables and the Resend sender are written; until their accounts exist, reports live in memory and the page says no email is sent. The same day also brought the landing page's scroll motion and Three.js hero (see `docs/DESIGN.md`). 29 new unit tests and 10 new browser tests.

**Learned:** _to be written by the author_

**Stuck on:** _to be written by the author_

**Tomorrow:** Create the Supabase project and Resend account, then send a real email and move the intake and lead limits to the shared store.

Facts recorded during the build:

- Next.js loads a module once for API routes and again for pages, so an in-memory store kept at module level was empty on the public page. It is now kept once per process.
- Without `SITE_URL`, a hard-coded fallback address sent share-image links to the wrong port. The layout now sets `metadataBase` only when `SITE_URL` is set and otherwise leaves it to Next.js, which uses the server's port locally and the project address on Vercel.
- The share image renderer needs `display: flex` on any element with more than one child and treats a React fragment as a row, so text is passed as single strings and the bars sit in an explicit column.
- Not done on Day 4: the Supabase project, a real email, and the shared store for rate limits. Price-drop alerts are collected but nothing sends them yet.
