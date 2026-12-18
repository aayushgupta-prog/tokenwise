# Unit economics

Meterline is fictional, so every input here is an assumption. The brief fixes one: 20% off list price.

## What a customer is worth

The tool shrinks the bill before Meterline sells anything, so we price the bill that is left. If the
report saves 60%, $15,000 left means a bill of $37,500 today.

| Step                                            | Amount           |
| ----------------------------------------------- | ---------------- |
| Usage at list price, after the report's changes | $15,000 / mo     |
| Customer pays, at 20% off                       | $12,000 / mo     |
| Contract value: 12 × $12,000                    | $144,000 / yr    |
| Meterline's gross margin, assumed 15%           | $21,600 / yr     |
| Less support, 4 hours a month at $75            | −$3,600 / yr     |
| **Contribution**                                | **$18,000 / yr** |
| **Lifetime value, if customers stay 2 years**   | **$36,000**      |

The margin is thin because Meterline resells capacity. At 10% margin, lifetime value falls to $21,600.

## From report to customer

| Channel type                | Big saving | Asks for a call | Qualified | Closes | Reports per customer |
| --------------------------- | ---------: | --------------: | --------: | -----: | -------------------: |
| Broad (launch, communities) |        12% |             10% |       50% |    20% |                  833 |
| Outreach to chosen teams    |        50% |             20% |       65% |    20% |                   77 |
| Prefilled from the gateway  |        60% |             25% |       60% |    25% |                   44 |

"Big saving" means over $1,000 a month. Each rate applies to the group before it: for broad traffic,
12% × 10% × 50% × 20% = 0.12%, or 1 in 833.

## Acquisition cost per channel

Work costs $75 an hour. A qualified call takes 3 hours with preparation and follow-up, so closing 1 in
5 costs $1,125 per customer, and 1 in 4 costs $900. Hours and reports come from [GTM.md](GTM.md).

| Channel     | Hours | Reports | Cost per report | Cost per customer | Value ÷ cost |
| ----------- | ----: | ------: | --------------: | ----------------: | -----------: |
| Outreach    |    30 |      35 |             $64 |            $6,070 |          5.9 |
| Gateway     |     8 |       8 |             $75 |            $4,233 |          8.5 |
| Launch      |    24 |      45 |             $40 |           $34,458 |          1.0 |
| Communities |    12 |      12 |             $75 |           $63,625 |          0.6 |

Outreach: $64.29 × 76.9 reports = $4,945, plus $1,125 for calls, is $6,070.

**Outreach and the gateway pay for themselves. Launches do not at this size.** They improve with volume, because
the work is fixed.

## What has to convert

We want lifetime value to be at least three times acquisition cost, so a customer can cost at most
$12,000. After calls, that leaves:

- **Broad:** $10,875 × 0.12% = $13 a report. The $1,800 launch needs about 138 reports, not 45.
- **Outreach:** $10,875 × 1.3% = $141 a report. At $64, the conversion rate could halve and still work.
- **Gateway:** $11,100 × 2.25% = $250 a report.

## $1M ARR in 18 months

**Counted as contract value:** $1,000,000 ÷ $144,000 = 7 customers. Contracts take about 3 months to
close, so the reports must arrive in the first 15 months:

| Source, per month     | Reports in 15 months | Customers |
| --------------------- | -------------------: | --------: |
| 35 from outreach      |                  525 |       6.8 |
| 8 from the gateway    |                  120 |       2.7 |
| 57 from broad traffic |                  855 |       1.0 |
| **Total**             |            **1,500** |  **10.5** |

That leaves room to lose a third of them and still have 7. For it to be true:

1. Month one's pace holds for 15 months, about 74 hours each month.
2. Half of the teams we pick really can save over $1,000 a month.
3. Customers still spend $15,000 a month at list price after taking our advice.
4. One call in five closes a 12-month commitment.

**Counted as gross profit,** $1M needs 47 customers, over four times this plan. The gateway
channel would have to grow from 8 reports a month to about 115.

**The weakest assumption is the third.** In the README's example the bill falls 92%, from $5,160 to
$405, and Meterline's 20% is then worth $81 a month. Good advice can remove the customer.
