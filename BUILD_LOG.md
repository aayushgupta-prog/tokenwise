# Build log

## Day 1 — 2026-12-15

**Hours worked:** _to be filled in by the author_

**Shipped today:** Requirements checklist, architecture draft, design tokens, shared components, and a responsive landing page with a working token meter. 9 unit tests cover the token arithmetic.

**Learned:** Axe flagged the intake example because `dt` and `dd` sat one `div` too deep inside the `dl`. "A nightly job tags 200k tickets" can mean 200k a month or 200k a night, a 30× difference, so the review step has to show how a volume was read.

**Stuck on:** TypeScript 7 and ESLint 10 are out, but `eslint-config-next` does not support them yet, so both are pinned one major version back. An LLM cost product called Tokenwise already exists, so the name needs a decision.

**Tomorrow:** Model catalogue with sourced prices, quality tiers per task, and the cost engine with a test that proves levers are not counted twice.

Assumptions made today:

- Meterline's 20% is applied to the bill left after the other levers and shown separately from the headline savings.
- Routing is considered only for lines that keep their current model.
