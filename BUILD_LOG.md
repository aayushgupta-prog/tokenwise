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
