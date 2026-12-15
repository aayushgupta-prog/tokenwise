# Tokenwise

A free LLM cost optimizer for engineers and founders who pay for model APIs. Describe a workload and
see what it costs today, which cheaper models fit it, and which pricing levers you are missing. Built
for Meterline, a fictional company, as a take-home assignment.

**Status:** in progress. Day 1 covers the landing page, the token meter and the design system. The
cost report is not built yet. See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Quick start

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No environment variables are needed yet.

| Command         | What it does                          |
| --------------- | ------------------------------------- |
| `npm run check` | Format check, lint, type-check, tests |
| `npm run build` | Production build                      |
| `npm start`     | Serve the production build            |
