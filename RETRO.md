# Retro

## 1. The hardest bug: what you suspected, tried, and what worked

The hardest part was getting Supabase to work properly and getting the AI intake to return appropriate answers. I had expected the frontend to be the biggest challenge. Making the parts work together reliably was harder.

The worst single bug was in the intake. On the first live run, a description that said "900 output tokens" came back as 9,000. The form marked that number as something the visitor had said, so a tenfold error would have looked like a fact.

**Suspected:** the prompt. It did not tell the model to copy numbers exactly.

**Tried:** a new instruction to copy token counts digit for digit. The model then read 900 correctly in all seven later runs. That still depended on the model behaving, so it was not enough.

**Worked:** a check in code. A number now counts as "stated" only if it appears in the visitor's own text. Anything else is marked "Our guess", so the visitor knows to check it.

Supabase had a problem of the same kind. Rate limits and the daily AI budget first lived in each server's memory, so a restart reset them and every extra server had its own allowance. They moved into the database, where each check is one atomic step. In a live test of 20 requests sent at once, with a limit of 3, exactly 3 got through.

Connecting an AI model or a database was not enough on its own. The answer had to be right for the visitor's workload, and the limit had to hold when it mattered.

## 2. A decision you reversed, and why

I changed the AI provider on Day 5. The intake was designed and written for Claude, but it had never run on the live API because there was no key.

When I went to set one up, the Anthropic API needed prepaid credit. I could not pay for it, so I switched to Google's Gemini, which has a free tier.

The change to the code was small. One direct request replaced the Anthropic SDK, and the prompt did not change for the switch. That was possible because the AI does only one job: it fills in the form. The cost calculations never depended on it.

The free tier had costs of its own:

- **Privacy.** Google may use free-tier text to improve its products, and people may read it. The form now says so before anyone presses the button.
- **Region.** Google's terms do not allow the free tier to serve visitors in the European Economic Area, Switzerland or the United Kingdom. The helper is switched off there, and the form works as usual.
- **Reliability.** The first Gemini model often passed the 25-second limit, so a faster one replaced it. The free tier is still sometimes too busy, and then the visitor fills in the form by hand.

What changed my mind was the cost: the feature needed a provider I could use without paying. It was also an example of something I learned this week, that being willing to change an approach at the last moment matters when something is not working as expected.

## 3. How the intake prompt evolved, with one input that broke an early version

The prompt started with clear rules: fill in the workload fields, use only listed models, and say which values the visitor stated. It had passed tests with prepared answers, but those tests could not show how a real model would read it.

The input that broke it was the brief's own example:

> "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."

One chat usually takes several API requests, and the prompt said to convert chats into requests. Its own example, however, gave "40k chats a month" as a stated request count. The prompt contradicted itself. After one edit, this input came back as 40,000 requests instead of 160,000, which would have cut that line's estimated cost to a quarter.

There were two fixes:

1. **In the prompt.** The example now says "40k requests a month", so it no longer conflicts with the rule.
2. **In the code.** A count of chats, conversations or sessions is never accepted as a stated request count. The converted number is marked "Our guess", and the visitor can correct it.

The same sentence showed another problem. "A nightly job that tags 200k tickets" was sometimes read as 200,000 a month and sometimes as 6 million. The prompt now says that a count for a nightly job is for one run.

The prompt improved by being tried on real descriptions, and the important rules moved into code. `PROMPTS.md` has the full prompt and the other failures.

## 4. AI coding tools: which, for what, what you did not trust, and one time it was wrong

I used AI agents extensively, mainly Claude Code. It wrote much of the code, the tests and the documents, including help with drafting this retro from my own notes. The commits carry a `Co-Authored-By: Claude` line. I set the direction, approved the plans and the design, set up the accounts, and decided what to change.

Using these tools well took more than asking them to build something. I had to explain requirements, give context, find problems in the output and guide it towards the result I wanted.

**What I did not trust:** a claim that something worked. I asked for tests and live checks before accepting it. The product follows the same idea: AI fills in the form, but plain code calculates every cost.

**One time it was wrong:** I asked for a live test of the daily AI budget and reviewed the plan before it ran. One step expected a new $0.12 reservation to fit after the total had settled at $4.39. It could not, because the cap was $4.50. I corrected it to $0.11, and separated two other checks that would have used up each other's budget. I also kept in a check that showed a real limit: a call that costs more than its reservation can push the total above the cap. The budget now stops at $4.50, which leaves room below $5, and the documents say this is not an absolute guarantee.

**What I would do differently:** give agents better, more detailed and more structured instructions from the beginning. When requirements are unclear, an agent makes assumptions, and those create work later. I would define the architecture, the boundaries and the acceptance criteria for each stage first, so that "finished" means more than "appears to work".

## 5. Self-rating, 1 to 10, one sentence each

| Area             | Rating | Why                                                                                                                                                                                                                                                 |
| ---------------- | -----: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discipline       |   9/10 | I maintained consistent progress throughout the six-day assignment, worked approximately 13.5 hours, completed the planned development milestones and ensured the project was committed across six different days.                                  |
| Code quality     |   8/10 | I focused on building a functional and maintainable application, with structured architecture, validation, automated testing and backend safeguards, and used AI-assisted development while reviewing and testing the generated implementation.     |
| Design sense     |   8/10 | I invested additional time in the frontend to create a polished, cohesive SaaS experience, focusing on visual consistency, usability, responsiveness and making the product feel more complete than a basic assignment prototype.                   |
| Problem-solving  |   8/10 | I worked through challenges involving Supabase integration, AI response handling, testing and changing implementation approaches when necessary, and learned to identify issues, investigate them and use AI tools to help resolve them.            |
| Product thinking |   7/10 | I considered the target users, cost optimisation problem, competitive landscape and potential business model, but customer discovery remains limited, and product-market fit, willingness to pay and the core differentiator still need validation. |

**Most proud of:** the frontend quality combined with the actual functionality. I wanted Tokenwise to feel like a polished SaaS product, not a basic technical assignment, and it has a working estimate, recommendations, AI-assisted intake and shareable reports behind the design.

**Still unproven:** that people want it. I sent ten LinkedIn messages and got one written reply, and I did not hold the three customer interviews the brief asked for. Three questions are open:

- **Product-market fit.** Is the problem painful enough for teams to look for another solution?
- **Willingness to pay.** Would the savings lead a team to pay for anything?
- **Differentiation.** Is starting from the workload a real advantage over tools such as LiteLLM?

If I started again, I would test the positioning and the customer problem much earlier.
