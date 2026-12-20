# Retro

> **NOT WRITTEN YET.** The author must answer each question in their own words, 150 to 400 words each.
> The facts listed come from the build log, as reminders. Delete them, and this note, when done.

## 1. The hardest bug: what you suspected, tried, and what worked

**[AUTHOR TO WRITE]** Which bug cost you the most time? What did you first think it was, and what did you
try that did not work? What finally showed you the cause?

Facts that may help:

- Saved reports were missing on the public page, because Next.js loaded the in-memory store twice.
- The Anthropic SDK's `messages.parse()` lost the token usage whenever the reply was not valid JSON.
- Rate limits and the spend cap were counted in each server's memory, so a restart reset them.

## 2. A decision you reversed, and why

**[AUTHOR TO WRITE]** Which of these was your call? What did you believe before, and what did you see that
changed your mind?

Facts that may help:

- The intake moved from Claude to Gemini's free tier, because the Anthropic API needs prepaid credit.
- The landing page changed direction several times: see "Fourth pass" in `docs/DESIGN.md`.
- Limits moved from server memory to Supabase.
- The landing page was rebuilt on the evening of Day 1.
- The engine first suggested switching provider for a model at the same price. It now stays put within 5%.

## 3. How the intake prompt evolved, with one input that broke an early version

**[AUTHOR TO WRITE]** Pick one input below. What came back, how did you notice, and why does the fix work?

Facts that may help (details in `PROMPTS.md`, under "What broke on real descriptions"):

- "900 output tokens" came back as 9,000, marked as something the visitor had said.
- The prompt said to turn chats into requests, but its own example treated chats as requests.

## 4. AI coding tools: which, for what, what you did not trust, and one time it was wrong

**[AUTHOR TO WRITE]** Which tools, for which parts? What did you decide yourself? What did you refuse to
trust without checking? The brief requires this disclosure.

Facts that may help:

- The commits carry a `Co-Authored-By: Claude` line, so a reviewer can see that Claude Code wrote much of
  the code and the documents.
- The landing page's sample report counted a saving that the engine leaves out. The Day 6 audit found it.

- The spend cap was first described as holding at $5. A live test then showed that settling a call could
  pass the cap.
- ARCHITECTURE.md said at least 36 intake calls a day. A later check found it could be 31.

## 5. Self-rating, 1 to 10, one sentence each

| Area             | Score        | Why          |
| ---------------- | ------------ | ------------ |
| Discipline       | **[AUTHOR]** | **[AUTHOR]** |
| Code quality     | **[AUTHOR]** | **[AUTHOR]** |
| Design sense     | **[AUTHOR]** | **[AUTHOR]** |
| Problem-solving  | **[AUTHOR]** | **[AUTHOR]** |
| Product thinking | **[AUTHOR]** | **[AUTHOR]** |
