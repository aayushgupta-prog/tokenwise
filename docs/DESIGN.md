# Design decisions

Fourth pass, 2026-12-18: a quieter, ledger-like direction, inspired by the restraint of established
financial products rather than by any one brand. The glass pass (2026-12-17) gave depth to almost
every surface; this pass keeps depth for the header and lets type, space and one accent do the work.
Earlier directions and their reasons are in [DESIGN_AUDIT.md](DESIGN_AUDIT.md). The idea and the
honesty rules below did not change.

Fifth pass, same day: depth and scroll motion on top of the ledger, without changing its palette,
type or surfaces. One Three.js scene behind the hero, smooth wheel scrolling, and two scroll-linked
moments on the landing page. Each is described under Motion with what it explains.

**Idea: show the repetition.** Every row of the hero wall is one request. The repeated prompt lines up
into a solid slab, while the new text and the answers have ragged ends. The waste is visible before
anyone reads a number. The same squares make the logo and the savings diagrams, and the closing screen
repeats a literal prompt.

**Honest by design.**

- The wall uses only arithmetic on the visitor's numbers. Row lengths vary for illustration, the page
  says so, and the average is preserved and tested. Hovering a row names only the exact repeated part.
- The report preview is labelled as made-up, names no real model, and derives its totals from its
  lines, so it always adds up.
- The proof row on the light section is counted from the catalogue at build time: the number of
  models, the providers (each linked to its own price page) and the date prices were checked. Nothing
  in it is typed by hand, and there are no customer logos or quotes because there are no customers.
- The results page shows the engine's own output and nothing else. The Meterline commitment saving is
  shown apart and never added to a headline figure. Savings under $50 a month are said plainly.
- The savings diagrams carry no figures.

## Colour

Two neutrals carry the page and one accent carries meaning. **Indigo means money you can save**: the
one main button on a screen, saving bars, saving figures, the repeated tokens in the wall, guessed
values to check, and keyboard focus. Cards, borders, icons, labels and the navigation stay neutral.

| Token                   | Value                           | Job                                         |
| ----------------------- | ------------------------------- | ------------------------------------------- |
| Ground, surface, raised | `#15151e`, `#1d1d28`, `#262633` | Night, slate and raised layers              |
| Line, line strong       | `#2e2e3b`, `#44444f`            | Hairlines and field borders                 |
| Ink, muted, faint       | `#ededf3`, `#b9b9c4`, `#8c8c99` | Text                                        |
| Accent, hover, ink      | `#4f5fe6`, `#5e6ef0`, `#9aa5f7` | Savings, the main action, focus             |
| Repeated, new, output   | `#4654d6`, `#6b6b80`, `#c9c9d3` | The three kinds of token in the wall        |
| Alert                   | `#f0a196`                       | Field errors, always with a written message |

White on the accent is about 5.1:1 and the faint text on Night about 5.6:1. One section, "Method and
proof", is set on a light Mist ground (`#ededf3`) with the same neutrals re-pointed, so it reads as the
page's one sheet of paper.

## Surfaces

| Surface | Where                                                | How                                                  |
| ------- | ---------------------------------------------------- | ---------------------------------------------------- |
| Ground  | The page                                             | Flat Night, no grid and no glow                      |
| Panel   | Token meter, report preview, intake example, results | Slate, hairline border, faint top light, 20px radius |
| Sheet   | Workload lines, result lines, the rail, quiet notes  | Slate, hairline border, 14px radius                  |
| Glass   | The sticky header and its menu only                  | Translucent Night, 12px blur, hairline bottom edge   |
| Control | Anything pressed or typed into                       | Fields on Night with a 1px border; pill buttons      |

Without `backdrop-filter` the glass falls back to an opaque Night. The pointer-following light of the
previous pass is gone, along with its listener.

**Type.** Funnel Display for headings and figures, Funnel Sans for text, no other face. Both are
variable, so the weights are chosen per role: headings about 450, large money figures 320 with lining
tabular numerals, body 390, labels 450 at 13px in sentence case. Labels carry no square marker. Step
numbers appear only in the estimate workspace, where the steps really are a sequence.

**Layout.** 12-column grid. The landing page opens on a centred headline with the token meter directly
under it as the product view, then editorial splits: a heading and short text beside a real product
view, never a grid of feature cards. The estimate page is a workspace: the steps on the left, a flat
sticky rail on the right with the step links, the counts and the one Calculate button. On phones the
rail follows the lines.

## Motion

Each movement explains a change. All of it uses two shared curves: `cubic-bezier(0.23, 1, 0.32, 1)`
out and `cubic-bezier(0.77, 0, 0.175, 1)` in-out.

| Moment                        | What it explains                     | Tool                      |
| ----------------------------- | ------------------------------------ | ------------------------- |
| First screen, once on load    | Reading order: headline, text, meter | CSS keyframes             |
| Example or caching toggle     | Which squares changed, row by row    | Canvas, about 0.9 s       |
| Slider drag                   | Direct response, no stagger          | Canvas, 340 ms            |
| Results figures               | That the number was worked out       | Anime.js count-up, 0.9 s  |
| Today vs after bar            | How much smaller the bill gets       | Anime.js scale, 1.1 s     |
| Savings by change             | The order the changes apply in       | Anime.js stagger, 110 ms  |
| Values the AI guessed         | What to check before calculating     | Anime.js stagger, 45 ms   |
| Closing prompt echo           | The same text, sent again and again  | Anime.js stagger, on view |
| Hero token stream             | Every request passes the meter       | Three.js, continuous      |
| Scrolling past the hero       | The stream pours into the meter      | GSAP scrub → Three.js     |
| Running bill beside levers    | Each lever starts from the last bill | GSAP trigger, Anime.js    |
| Catalogue counts (method)     | The proof is counted, not typed      | GSAP trigger, Anime.js    |
| Result line cards             | Reading order down the report        | GSAP batch, 0.5 s, once   |
| Wheel scrolling, anchor links | Where the page is going              | Lenis on the GSAP ticker  |
| Navigation, menu, buttons     | Current section, press, open         | CSS transitions           |
| New line card, field messages | Where the new thing appeared         | CSS `@starting-style`     |

The first-screen entrance started as an Anime.js timeline. Lighthouse showed it holding the hero text
back until JavaScript loaded, which moved Largest Contentful Paint from 0.9 s to 3.0 s on a throttled
phone. It is now CSS, which starts at first paint, and LCP is back to 0.9 s.

Anime.js 5.1.0 is pinned exactly and loaded by module (`animation`, `utils`, `scope`,
`easings/cubic-bezier`), about 16 KB gzipped in one shared chunk. Every animation lives in a scope
that is reverted on unmount.

Reduced motion shows every figure at its final value, makes the wall change instantly and removes all
movement: no Lenis, no GSAP, no Three.js. Without JavaScript all text is visible. Headings and paragraphs never animate on scroll.

**Who owns what.** Two libraries never move the same property of the same element.

| Library              | Owns                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| CSS                  | The first-screen entrance, hover, press, focus, the running bill's bar |
| Anime.js             | Every figure that counts and every bar or highlight inside a component |
| GSAP + ScrollTrigger | Scroll positions, the hero's scroll value, the result cards' settle-in |
| Lenis                | Wheel smoothing only; touch scrolling stays native                     |
| Three.js             | The hero canvas                                                        |

Lenis and the Three.js scene share one frame loop, `gsap.ticker`, which runs every frame. The only
other loops are short-lived: Anime.js's engine while one of its animations plays, and the wall
painter while the wall changes. GSAP, Lenis
and Three.js load after the page is idle, through dynamic imports, so the first paint and the CSS
entrance are unchanged. Anchor links and the estimate's focus jumps (to the lines, the first error and
the results heading) glide through Lenis, keep the header's scroll padding and move focus to the
target. CSS `scroll-behavior` is switched off while Lenis runs, so the wheel is never smoothed twice.

**3D, reversed.** The third pass rejected 3D because there was no object to show. The token stream
is not an object: it is the wall's idea in motion, in the wall's colours, with no figures. About
2,400 points (1,100 on phones) and one thin lit ring, two draw calls, pixel ratio capped at 2 (1.5 on
phones). It renders only while on screen and in a visible tab, is disposed on unmount and on a lost
WebGL context, and tightens and dims as the hero scrolls away. On phones it stays a low ribbon under
the buttons, because the text there spans the full width. Without WebGL, without script, with
reduced motion or with Save-Data, a still SVG of the same stream stays in its place and Three.js
never downloads.

**Pinning, rejected.** The levers' running bill uses CSS `position: sticky` and plain ScrollTrigger
callbacks, not a GSAP pin, so no spacer is inserted and nothing jumps when heights change. It runs on
screens 1024px and wider; narrower screens show the final bill with every lever applied.

**Glass stays on the header.** The brief suggested glass for the meter and the estimate rail. Nothing
moves under the rail, and the meter sits beside the stream rather than over it, so blur there would
cost paint time and show nothing. The header is the one surface that moving content passes beneath.

**Accessibility.** The wall has a table with the exact values. The savings chart is a list with a
figure on every row. Count-ups give screen readers the final value only. Controls are at least 44px
tall. Nothing shifts when the estimate page loads or a control is used. Data colours pass colour-blind
separation and 3:1 contrast.
