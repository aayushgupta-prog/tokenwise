# Design decisions

Third pass, 2026-12-17: glass surfaces, an estimate workspace and the full results view. The second
direction (2026-12-15) replaced a light page with petrol bands; the reasons are in
[DESIGN_AUDIT.md](DESIGN_AUDIT.md). The idea and the honesty rules below did not change.

**Idea: show the repetition.** Every row of the hero wall is one request. The repeated prompt lines up
into a solid slab, while the new text and the answers have ragged ends. The waste is visible before
anyone reads a number. The same squares make the logo and the savings diagrams, and the closing screen
repeats a literal prompt.

**Honest by design.**

- The wall uses only arithmetic on the visitor's numbers. Row lengths vary for illustration, the page
  says so, and the average is preserved and tested. Hovering a row names only the exact repeated part.
- The report preview is labelled as made-up, names no real model, and derives its totals from its
  lines, so it always adds up.
- The results page shows the engine's own output and nothing else. The Meterline commitment saving is
  shown apart and never added to a headline figure. Savings under $50 a month are said plainly.
- The savings diagrams carry no figures.

## Surfaces

Four kinds of surface, so depth means something.

| Surface | Where                                                          | How                                                       |
| ------- | -------------------------------------------------------------- | --------------------------------------------------------- |
| Ground  | The page                                                       | `#080b13` with a faint 64px grid under the first screen   |
| Sheet   | Workload lines, results lines, the estimate rail               | Opaque `surface`, hairline border, 14px radius            |
| Glass   | Header, the token meter, the results summary, the menu         | Translucent fill, 18px blur (10px on phones), top light   |
| Control | Anything pressed or typed into                                 | 8px radius, inset shadow on fields, press scale 0.97      |

Glass is kept to those places. Without `backdrop-filter` it falls back to the opaque surface. On a
fine pointer the light inside the token meter and the results summary follows the pointer: one
listener for the page, at most one style write a frame, nothing on touch screens.

| Token                   | Value                           | Job                                                     |
| ----------------------- | ------------------------------- | ------------------------------------------------------- |
| Ground, surface, raised | `#080b13`, `#0d1320`, `#151d2e` | Navy-charcoal layers                                    |
| Line, line strong       | `#1c2638`, `#2e3d57`            | Structure                                               |
| Ink, muted, faint       | `#eef3fb`, `#a3b1c9`, `#8392ad` | Text                                                    |
| Mint                    | `#35d6a8`                       | Money you can reach, and the action that gets you there |
| Blue, white             | `#5f7fc4`, `#dfe7f5`            | New input and current cost, output                      |
| Radii                   | 8, 14, 20px                     | Control, sheet, glass panel                             |

**Type.** Funnel Display for headings and figures, Funnel Sans for text, no other face. Every money
figure uses lining tabular numerals, so columns of prices line up and count-ups do not jitter. A small
mint square marks annotations.

**Layout.** 12-column grid. The estimate page is a workspace: the steps on the left, a sticky rail on
the right with the step links, the counts and the one Calculate button. On phones the rail follows the
lines.

## Motion

Each movement explains a change. All of it uses two shared curves: `cubic-bezier(0.23, 1, 0.32, 1)`
out and `cubic-bezier(0.77, 0, 0.175, 1)` in-out.

| Moment                         | What it explains                       | Tool                         |
| ------------------------------ | -------------------------------------- | ---------------------------- |
| First screen, once on load     | Reading order: headline, text, meter   | CSS keyframes                |
| Example or caching toggle      | Which squares changed, row by row      | Canvas, about 0.9 s          |
| Slider drag                    | Direct response, no stagger            | Canvas, 340 ms               |
| Results figures                | That the number was worked out         | Anime.js count-up, 0.9 s     |
| Today vs after bar             | How much smaller the bill gets         | Anime.js scale, 1.1 s        |
| Savings by change              | The order the changes apply in         | Anime.js stagger, 110 ms     |
| Values the AI guessed          | What to check before calculating       | Anime.js stagger, 45 ms      |
| Closing prompt echo            | The same text, sent again and again    | Anime.js stagger, on view    |
| Navigation, menu, buttons      | Current section, press, open           | CSS transitions              |
| New line card, field messages  | Where the new thing appeared           | CSS `@starting-style`        |

The first-screen entrance started as an Anime.js timeline. Lighthouse showed it holding the hero text
back until JavaScript loaded, which moved Largest Contentful Paint from 0.9 s to 3.0 s on a throttled
phone. It is now CSS, which starts at first paint, and LCP is back to 0.9 s.

Anime.js 5.1.0 is pinned exactly and loaded by module (`animation`, `utils`, `scope`,
`easings/cubic-bezier`), about 16 KB gzipped in one shared chunk. Every animation lives in a scope
that is reverted on unmount.

Reduced motion shows every figure at its final value, makes the wall change instantly and removes all
movement. Without JavaScript all text is visible. Headings and paragraphs never animate on scroll.

**3D was considered and rejected.** `img2threejs` rebuilds a photographed object as Three.js code.
There is no object here, and a 3D library would add weight for decoration only.

**Accessibility.** The wall has a table with the exact values. The savings chart is a list with a
figure on every row. Count-ups give screen readers the final value only. Controls are at least 44px
tall. Nothing shifts when the estimate page loads or a control is used. Data colours pass colour-blind
separation and 3:1 contrast.
