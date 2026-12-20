# Customer conversations

> **This requirement is not met.** The brief asks for three real conversations of 10 to 15 minutes with
> people who pay for LLM APIs. None took place. This file records what was done instead: ten LinkedIn
> messages and one written reply. A message exchange is not an interview, and nothing here is presented
> as one.

| Asked for                                      | What exists                           |
| ---------------------------------------------- | ------------------------------------- |
| Three conversations, 10 to 15 minutes each     | None                                  |
| Role, company stage and monthly spend for each | Not collected                         |
| Three or more direct quotes from each          | Two written quotes, from one person   |
| What each conversation changed in the product  | Nothing yet. See "What it may change" |

## What was done

**Objective.** Find people who choose or pay for LLM APIs, and learn how they decide between cost and
quality.

**Approach.** Ten personalised LinkedIn messages, sent by the author.

**Result.** Ten messages sent, one reply recorded here. The people are not named, because
no permission to name them in a public repository is recorded.

## The one reply

From **P.S.**, in writing on LinkedIn. Role, company stage and LLM spend are not recorded, so they are
not given.

On cost against quality:

> "TBH we always prefer quality over cost but for some non concerning areas, we also recommend cost
> effective models."

Then a question back:

> "What will be your market differentiation in this field? Because as of today we can do these easily
> using various tools like Azure Phoenix, LiteLLM."

The author answered that Tokenwise is exploring a workload-first decision layer, for understanding LLM
spend and possible savings. The author then asked how P.S.'s team checks quality when it recommends a
cheaper model. No answer to that is recorded.

## What can fairly be drawn from it

These are readings of one reply, not findings.

- **Quality comes first, and the line is drawn per use.** P.S. does not reject cheaper models. They are for
  areas that matter less. A single "switch to this model" answer for a whole company would miss that.
- **The alternative is a tool people already have.** LiteLLM is a gateway, and "Azure Phoenix" may mean
  Arize Phoenix, which traces and evaluates LLM calls. P.S. sees the problem as already solvable with them.
- **The difference has to be said early.** The only question that came back was what sets this apart.

The second quote was the most useful part. Until then [GTM.md](GTM.md) named no alternative tool, and
the reply named two.

## What is still unknown

- Whether anyone with a large API bill would use the tool, or trust its answer enough to switch models.
- Whether the people it helps have bills large enough to interest Meterline.
- How teams check that a cheaper model is good enough, which decides whether a saving is ever taken.
- What teams spend, and whether they know their token counts.
- Every conversion rate in [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md).

## What it may change

Nothing was built because of this reply. It bears on three things:

1. **Quality per line.** The form already asks for a quality bar on each line, built before this reply. The
   reply fits that choice but does not prove it.
2. **Positioning.** [GTM.md](GTM.md) now says how the tool differs from a gateway or a tracing tool.
3. **Checking quality.** The report says to test a cheaper model on your own prompts, but does not help do
   it. If interviews show that this is where teams stop, a side-by-side check comes before any new lever.

The questions ready for real interviews are in [docs/INTERVIEW_GUIDE.md](docs/INTERVIEW_GUIDE.md).
