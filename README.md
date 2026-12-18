# Tokenwise

A free LLM cost optimizer for engineers and founders who pay for model APIs. Describe a workload and
see what it costs today, which cheaper models fit it, and which pricing levers you are missing. Built
for Meterline, a fictional company, as a take-home assignment.

**Status:** in progress. Built: the landing page, the workload form with plain-English intake, the
cost engine and report, saving and sharing a report, and the lead form. Reports, leads, rate limits
and the daily LLM spend cap are kept in Supabase. Email is written for Resend but not configured, so
the site sends none and says so. See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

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

| Variables                             | What they turn on                                                     |
| ------------------------------------- | --------------------------------------------------------------------- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Saved reports, leads, and limits shared by every server instance      |
| `ANTHROPIC_API_KEY`                   | The plain-English intake, capped at $4.50 a UTC day and never over $5 |
| `RESEND_API_KEY`, `EMAIL_FROM`        | The email with a report's link (needs a verified sending domain)      |
| `SITE_URL`                            | Absolute links in share tags and email                                |
| `REPORT_STORE=memory`                 | Keep everything in memory, writing nothing to Supabase                |

For Supabase, run each file in `supabase/migrations` once, in name order, in the project's SQL
editor: `20261218000000_reports_and_leads.sql`, then `20261219000000_durable_limits.sql`.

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
