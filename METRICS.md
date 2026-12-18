# Metrics

People use this tool when a bill hurts, a few times a year. Daily use would mean nothing.

## North Star

**High-saving reports kept, per month:** reports that find over $1,000 a month to save and that the
visitor then saves.

Finding a large saving means the right team came. Saving the report means they believed it enough to
keep or share it. Both have to happen before Meterline has anyone to sell to. Call requests matter more
to revenue, but at about one a week they are too rare to steer by.

## Three input metrics

| Metric            | Definition                                         | What it tells us                       | Planning value          |
| ----------------- | -------------------------------------------------- | -------------------------------------- | ----------------------- |
| Completion rate   | Estimates calculated ÷ visits to `/estimate`       | Is the form too hard?                  | 40%                     |
| High-saving share | Reports over $1,000 a month ÷ estimates calculated | Are we reaching teams with real bills? | 12% broad, 50% outreach |
| Keep rate         | High-saving reports saved ÷ high-saving reports    | Do they trust the answer?              | 30%                     |

Multiplied by visits, these three give the North Star. The planning values are guesses to replace with
real numbers. The high-saving shares match [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md).

## What to instrument first

**The step from opening `/estimate` to a calculated result.** Today the database records only saved
reports and leads, so everyone who gives up is invisible. Four events cover it, with no personal data:

1. `/estimate` opened, with the source of the visit
2. Form filled, by hand or by the description box
3. Estimate calculated, with the saving band only
4. Report saved

The second event also shows whether the AI intake helps people finish, which is the reason it exists.
After that, count new estimates started from a shared report.

## The number that would change our direction

**High-saving share below 5% after 300 calculated estimates.** The plan assumes 12% from broad traffic.
At 5%, a customer takes 2,000 reports instead of 833, and no free channel pays for that. We would stop
the public launches and put the time into outreach and prefilled gateway reports.

A second signal points at the offer instead: 50 high-saving reports kept and fewer than 3 call requests.
The right people would be there and trust the numbers, but not want what Meterline sells. We would
change the offer before bringing in more traffic.
