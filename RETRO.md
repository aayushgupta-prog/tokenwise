# Retro

> **NOT WRITTEN YET.** The author must answer each question in their own words, 150 to 400 words each.
> The facts listed come from the build log, as reminders. Delete them, and this note, when done.

## 1. The hardest bug: what you suspected, tried, and what worked

**[AUTHOR TO WRITE]**

Facts that may help:

- Saved reports were missing on the public page, because Next.js loaded the in-memory store twice.
- The Anthropic SDK's `messages.parse()` lost the token usage whenever the reply was not valid JSON.
- Rate limits and the spend cap were counted in each server's memory, so a restart reset them.

## 2. A decision you reversed, and why

**[AUTHOR TO WRITE]**

Facts that may help:

- Limits moved from server memory to Supabase.
- The landing page was rebuilt on the evening of Day 1.
- The engine first suggested switching provider for a model at the same price. It now stays put within 5%.

## 3. How the intake prompt evolved, with one input that broke an early version

**[AUTHOR TO WRITE]**

Facts that may help (details in `PROMPTS.md`, under "What broke on real descriptions"):

- "900 output tokens" came back as 9,000, marked as something the visitor had said.
- The prompt said to turn chats into requests, but its own example treated chats as requests.

## 4. AI coding tools: which, for what, what you did not trust, and one time it was wrong

**[AUTHOR TO WRITE]** Which tools, for which parts, and what did you check yourself?

Facts that may help:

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
