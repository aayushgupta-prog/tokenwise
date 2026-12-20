# Tokenwise

A free LLM cost optimizer for engineers and founders who pay for model APIs. Describe a workload and
see what it costs today, which cheaper models fit it, and which pricing levers you are missing. Built
for Meterline, a fictional company, as a take-home assignment.

- **Live site:** https://tokenwise-iota.vercel.app
- **Demo video:** _not recorded yet_

**Not done:**

- **Customer interviews.** The three required conversations did not happen.
  [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) says what was done instead.
- **Email.** Sending is written for Resend and tested with a stub, but there is no sending domain, so
  the site sends none and says so.

## Screenshots

![The landing page: "See what your LLM bill should be"](docs/screenshots/landing.png)

![A report: today's bill, the bill after changes, and what each change saves](docs/screenshots/report.png)

![The workload form, with one line filled in](docs/screenshots/form.png)

The workload in these screenshots is an example, not a customer's.

## Quick start

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no environment variables the site runs: the intake helper is off,
and reports, rate limits and spend are kept in the server's memory.

## Configuration

Copy `.env.example` to `.env.local`, which Git ignores, and fill in what you need. Every variable
is explained there. Secrets stay on the server and never reach the browser.

| Variables                             | What they turn on                                                                                   |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Saved reports, leads, and limits shared by every server instance                                    |
| `GEMINI_API_KEY`                      | The plain-English intake. A free key from [Google AI Studio](https://aistudio.google.com) is enough |
| `RESEND_API_KEY`, `EMAIL_FROM`        | The email with a report's link (needs a verified sending domain)                                    |
| `SITE_URL`                            | Absolute links in share tags and email                                                              |
| `REPORT_STORE=memory`                 | Keep everything in memory, writing nothing to Supabase                                              |

For Supabase, run each file in `supabase/migrations` once, in name order, in the project's SQL
editor: `20261218000000_reports_and_leads.sql`, then `20261219000000_durable_limits.sql`.

## Deploy

Any host that runs Next.js works. On Vercel:

1. Import the GitHub repository. The defaults are right: `npm run build`, Node.js 22 or newer.
2. Run the two Supabase migrations above.
3. Add the variables from the table. **The two Supabase ones are required in production:** without them
   saving is off, and each server instance counts limits and LLM spend separately.
4. Set `SITE_URL` to the public address, and deploy.
5. Keep the Gemini key on the free tier, where Google charges nothing. If you turn billing on, set a
   spend limit there too.

Google's terms allow the free tier to serve visitors everywhere except the European Economic Area,
Switzerland and the United Kingdom. The intake route turns the AI helper off there, using the country
header Vercel sends. On another host, send `x-vercel-ip-country` or turn the AI off.

## Commands

| Command            | What it does                                                     |
| ------------------ | ---------------------------------------------------------------- |
| `npm run dev`      | Development server                                               |
| `npm run check`    | Format check, lint, type-check, unit tests                       |
| `npm run test:e2e` | Browser tests on a production build (writes nothing to Supabase) |
| `npm run build`    | Production build                                                 |
| `npm start`        | Serve the production build                                       |

How the system fits together is in [ARCHITECTURE.md](ARCHITECTURE.md), and what the tests cover is in
[TESTS.md](TESTS.md).

## Decisions

1. **The LLM fills in the form and never does the sums.** A model could write the whole report, but a
   wrong number would look as confident as a right one. Plain code calculates every cost, so results are
   repeatable and testable. The cost: the visitor has one more step, reviewing the form.
2. **Savings are applied in order, not added up.** Each change starts from the bill the last one left.
   Quoting each saving alone would give a bigger headline that nobody could reach. Meterline's 20% stays
   out of the total for the same reason, although it is what Meterline sells.
3. **No public benchmark score means no recommendation.** This leaves out some cheap models that may be
   fine. We preferred that to guessing quality from a name or a price.
4. **If the limits cannot be checked, the request is refused.** When Supabase is down, saving and the AI
   helper stop, though the form and the calculation keep working. The other choice was to let requests
   through and risk the LLM bill.
5. **Public reports and leads are separate tables.** The share page reads only the reports table, so it
   cannot show an email by mistake. The cost: one more table, and no joined view of who saved what.

The reasoning behind the stack and the lever order is in [ARCHITECTURE.md](ARCHITECTURE.md).
