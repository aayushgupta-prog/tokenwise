# Design audit of the first landing page

Reviewed on 2026-12-15 at 320, 375, 768, 1024, 1440 and 1920px, before the redesign.

**Keep:** the token arithmetic and its tests, the 320px behaviour, the plain copy, the marked guesses,
and one colour with one meaning.

| Finding                  | Where                 | Why it matters                                                                                |
| ------------------------ | --------------------- | --------------------------------------------------------------------------------------------- |
| Weak product picture     | Token meter           | It shows one request, so "repeated" is only a colour. Nothing on screen actually repeats      |
| The output is never seen | Whole page            | A visitor is asked to want a report that the page does not show                               |
| Generic layout           | AI and code section   | Three equal text columns. It could belong to any product                                      |
| Underused space          | Levers, questions     | A third of the desktop width stays empty beside long lists, and the quote panel is half blank |
| Same section shape       | Everything below hero | Heading, paragraph, block, repeated five times at the same size and spacing                   |
| Flat hierarchy           | Titles at 48px        | Every section title has the same weight, so nothing is more important than anything else      |
| Weak lever diagrams      | Savings list          | 90px glyphs need the text to explain them, which is the wrong way round                       |
| No ending                | Bottom of the page    | The page stops at the questions, with no closing action                                       |
| No wayfinding            | Navigation            | It scrolls away, has no action or current section, and phones get no menu                     |
| Motion without meaning   | Hero                  | One wipe on load. Changing an input shows a new state but not what changed                    |

## Second critique, after the rebuild

Reviewed on screenshots at all six widths, using the impeccable critique rubric.

| Weakest area       | Problem                                                         | Fix                                                                 |
| ------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------- |
| Closing screen     | Prompt lines wrapped, so the headline was buried under 20 lines | One line per copy, fading out, with the headline at display size    |
| Wide savings cells | A third of each cell was empty                                  | Text and diagram side by side in wide cells, stacked in narrow ones |
| Method, lower half | A bare list of fields with no reason to care                    | Each item now says why it is recorded                               |

Also fixed: the key sentence sat below the first screen, sliders were far from the wall on phones,
two bright buttons competed on one screen, and the preview shifted when its line changed.
