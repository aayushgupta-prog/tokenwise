# Design decisions

Second direction, 2026-12-15. It replaced a light page with petrol bands. The reasons are in
[DESIGN_AUDIT.md](DESIGN_AUDIT.md).

**Idea: show the repetition.** Every row of the hero wall is one request. The repeated prompt lines up
into a solid slab, while the new text and the answers have ragged ends. The waste is visible before
anyone reads a number. The same squares make the logo and the savings diagrams, and the closing screen
repeats a literal prompt.

**Honest by design.**

- The wall uses only arithmetic on the visitor's numbers. Row lengths vary for illustration, the page
  says so, and the average is preserved and tested.
- The report preview is labelled as made-up, names no real model, and derives its totals from its
  lines, so it always adds up.
- The savings diagrams carry no figures.

| Token                   | Value                           | Job                                                     |
| ----------------------- | ------------------------------- | ------------------------------------------------------- |
| Ground, surface, raised | `#090d16`, `#0e1421`, `#151d2e` | Navy-charcoal layers. Depth comes from steps, not glow  |
| Line, line strong       | `#1e293c`, `#31415d`            | Structure. Sections are ruled, not boxed                |
| Ink, muted, faint       | `#eef3fb`, `#a3b1c9`, `#8392ad` | Text                                                    |
| Mint                    | `#35d6a8`                       | Money you can reach, and the action that gets you there |
| Blue, white             | `#5f7fc4`, `#dfe7f5`            | New input and current cost, output                      |

**Type.** Funnel Display for headings and figures, Funnel Sans for text. The notched stems echo the
squares. Eight faces were compared on the real headline first.

**Layout.** One framed panel on the page, the report. Everything else is ruled on a 12-column grid, with
savings cells split 7/5 then 5/7.

**Motion.** Each movement explains a change. All of it uses two shared curves.

| Moment                    | What it explains                  | How                                |
| ------------------------- | --------------------------------- | ---------------------------------- |
| Example or caching toggle | Which squares changed, row by row | Canvas, interruptible, about 0.9 s |
| Slider drag               | Direct response, no stagger       | Canvas, 340 ms                     |
| Bill chart, routing lines | The order of the steps            | Plays once on entering the screen  |
| Navigation                | The current section               | Transform, 300 ms                  |

Reduced motion makes the wall change instantly and removes all movement. Without JavaScript all text
is visible. Headings and paragraphs never animate on scroll.

**3D was considered and rejected.** `img2threejs` rebuilds a photographed object as Three.js code.
There is no object here, and the library would cost more than the whole page's current scripts.

**Accessibility.** The wall has a table with the exact values. Controls are at least 44px tall. Nothing
shifts when a control is used. Data colours pass colour-blind separation and 3:1 contrast.
