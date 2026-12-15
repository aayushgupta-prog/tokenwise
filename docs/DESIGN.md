# Design decisions

**Idea.** The product's raw material is tokens, so tokens are the visual language. One square stands
for a fixed number of tokens in the logo, the hero, the lever diagrams and, later, the share image.

**The hero is a working instrument.** It draws one request to scale and shows how much of the input
is the same text sent again. It uses only arithmetic on the visitor's numbers, so it makes no price claim.

| Token       | Value                | Job                                               |
| ----------- | -------------------- | ------------------------------------------------- |
| Petrol      | `#0f4a4c`            | Brand ground for anything measured                |
| Yellow      | `#f5bd1f`            | Spend you could recover. Never used as decoration |
| Blue, coral | `#4aa9d1`, `#f27a55` | New input, output                                 |
| Ink, muted  | `#0b2f32`, `#48646a` | Text                                              |
| White, mist | `#ffffff`, `#edf3f3` | Page grounds                                      |

**Type.** Archivo, one variable file. Headings use its width axis (112%), like lettering on a meter
plate. Body text stays at normal width. Figures are tabular in tables.

**Motion.** One entrance: the request is dealt onto the board. Otherwise only responses to input, all
under 200 ms. Reduced motion removes the entrance.

**Rules.**

- Charts sit beside a table with the exact values. Colour is never the only label.
- Controls are at least 44px tall. Nothing moves while a slider is dragged.
- The three data colours were checked for colour-blind separation and 3:1 contrast on petrol. Yellow is
  deliberately brighter than the other two because it carries the message.
