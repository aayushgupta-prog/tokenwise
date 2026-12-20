# Go to market

Every number here is a plan or an assumption, not a result. No customer interview has tested them, and
one written reply is all the feedback so far ([CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md)).
The costs and conversion rates behind them are in [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md).

## Who it is for

**The CTO or first engineering lead at a seed to Series A software company of 10 to 60 people, with an
LLM feature in production and an API bill of $20,000 to $100,000 a month.**

This person chose the model, sees the invoice and can change both without a meeting. Smaller teams get
just as much from the report, but after its changes their bill is too small for a commitment. Far above
this range, a platform team already works on cost.

## The moment they need it

The invoice arrived and it is up by half, or a founder asked why gross margin fell. Nothing broke, so
nobody owns the problem. They search for "reduce OpenAI API costs", "gpt-4o cheaper alternative",
"prompt caching worth it" or "LLM cost calculator". Those searches lead to price tables. None of them
says what to change first for this workload.

## Why not LiteLLM or a tracing tool

The one person who replied to our outreach asked this. A gateway such as LiteLLM routes calls, and a
tracing tool such as Phoenix shows them. Both have to be connected to your code first. Tokenwise needs
only a sentence, so it comes **before** them: it shows whether the saving is worth the work.

## Where they spend time

- **Forums:** Hacker News, r/LLMDevs and the OpenAI Developer Community, in threads about bills,
  caching and rate limits.
- **Chat:** the Latent Space Discord and the MLOps Community Slack.
- **Newsletters:** Latent Space, TLDR AI and The Pragmatic Engineer.
- **X:** a private list of engineers who post their own token bills or caching results.

## The first 100 users in 30 days, with no paid budget

A user is someone who completes a report. The plan takes 74 hours of work.

| Channel              | What we do                                                                                                                                         | Users |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----: |
| Direct outreach      | Find 120 teams that wrote publicly about LLM cost or scale. Send each a short note about their own post, and offer to go through a report together |    35 |
| Launch               | One Show HN in week 2 about the method: how savings get counted twice, and how we avoid it. Product Hunt in week 3, with what Show HN taught us    |    45 |
| Communities          | Answer 20 existing cost questions in full, in the thread. Link a report only when it is the answer                                                 |    12 |
| Meterline's own data | Send prefilled reports, as described below                                                                                                         |     8 |

**Week 1** is outreach only, to find the step that confuses people before a crowd sees it. **Week 4** goes
to whichever channel produced the most reports with over $1,000 a month to save.

## The channel only Meterline could use

Meterline runs a routing gateway, so it already sees real model mix, token counts and repeated prefixes
for teams on it and teams in a trial. With their permission, it can send each one a **prefilled report
built from their own traffic**. Nobody has to guess a token count, which is the hardest part of the
form. A calculator built by anyone else has no traffic to fill it with.

## What good week-1 numbers look like

Week 1 is outreach only, so the numbers are small:

| Number                                   | Good | Worrying |
| ---------------------------------------- | ---: | -------: |
| Notes sent                               |   40 |       20 |
| Completed reports                        |   12 |        4 |
| Reports with over $1,000 a month to save |    6 |        1 |
| Requests for a call                      |    1 |        0 |

Few reports means the note is wrong. Many reports with little to save means the list is wrong. Large
savings but no call after three weeks means the offer is wrong.
