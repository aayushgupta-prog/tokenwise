# Model tiers

Which models are good enough for which job. The engine may only recommend a model that has a tier for
the user's task. `src/lib/catalogue/tiers.ts` holds the same scores, and a test fails if a rated
model's tier or score differs from the table here.

## How it works

| What the user chose | Lowest tier we recommend |
| ------------------- | ------------------------ |
| Must stay frontier  | Frontier                 |
| Good enough is fine | Strong                   |
| Cheapest that works | Basic                    |

1. Each task uses **one public benchmark**, so models are compared on the same test.
2. **No score means no recommendation.** We do not guess from a model's name, price or older versions.
3. **Cut-offs are our judgement.** We placed them in gaps between scores where we could. Arena's own
   95% ranges for these models run from about 4 to 20 points either side, so models just above and
   just below a line are close to equal. The tightest calls are the frontier line for classification
   (GLM-5.3 clears it by 1 point, GLM-5.3 Flash misses it by 2) and Claude Fable 5.2 in chat, which
   clears it by 1.

## Sources

Scores were read on 2026-12-16, except AutomationBench-AA, which was read again on 2026-12-19 after
its version changed. The Omniscience scores were checked again that day and had not changed.

- **Arena** (formerly LMArena): the official
  [leaderboard dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset), published
  2026-12-15, licensed CC-BY-4.0.
- **Artificial Analysis:** [AA-Omniscience](https://artificialanalysis.ai/evaluations/omniscience) and
  [AutomationBench-AA](https://artificialanalysis.ai/evaluations/automationbench-aa), run independently
  of the model makers. Those pages show each model's highest setting first. The settings we use are in
  the data behind the site's [full leaderboard](https://artificialanalysis.ai/leaderboards/models).

## Reasoning effort

Most of these models can think for longer, which raises both the score and the bill.

- **Artificial Analysis** publishes a score per setting. We use the API's default: medium for OpenAI,
  Claude Opus 5.5, Claude Haiku 5.5 and Gemini 4 Carbon, and high for Claude Fable 5.2, Claude Sonnet
  5.5, Gemini 4 Neon, Gemini 4 Hydrogen and DeepSeek V4 Pro. We found no documented default for
  Mistral Large 4, so we use its lower published score (medium).
- **Two scores are at maximum effort,** because no other was published: DeepSeek V4.1 Flash and
  GLM-5.3 Flash. Expect less at their default settings.
- **Arena** lists one or a few settings per model, usually high or maximum. These scores are closer to a
  ceiling than a typical result.

This is the biggest limit of the tiers. The engine assumes a new model uses the same number of tokens
as the old one, and a small model at high effort may use more.

## Open-weight models

Scores belong to the model, not the host. Together serves Kimi K3.1 Pro in NVFP4 and both GLM models in
FP4, which are compressed formats, so quality there may be slightly lower than the benchmark.

## Chat

**Source:** [Arena Text, overall rating](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)

People compare two anonymous answers to the same prompt and pick the better one. That is the closest public measure of a chat reply a user will like.

Cut-offs: frontier 1480, strong 1410, basic 1280.

| Model                 | Tier     | Score |
| --------------------- | -------- | ----- |
| GPT-6.3 Astra         | Frontier | 1546  |
| Gemini 4 Carbon       | Frontier | 1538  |
| Gemini 4 Neon         | Frontier | 1521  |
| Claude Opus 5.5       | Frontier | 1511  |
| Gemini 4 Hydrogen     | Frontier | 1507  |
| Claude Fable 5.2      | Frontier | 1481  |
| GLM-5.3               | Strong   | 1475  |
| GLM-5.3 Flash         | Strong   | 1470  |
| Claude Sonnet 5.5     | Strong   | 1469  |
| Kimi K3.1 Pro         | Strong   | 1460  |
| DeepSeek V4 Pro       | Strong   | 1445  |
| Gemini 3.5 Flash-Lite | Strong   | 1435  |
| GPT-6.1 Terra         | Strong   | 1424  |
| Mistral Large 4       | Strong   | 1416  |
| GPT-6.2 Sol           | Strong   | 1415  |
| Claude Haiku 5.5      | Basic    | 1399  |
| GPT-6 Luna            | Basic    | 1389  |
| gpt-oss-120b          | Basic    | 1365  |
| gpt-oss-20b           | Basic    | 1288  |

No score found, so never recommended here: Mistral Small 4, Ministral 3 (3B), DeepSeek V4.1 Flash.

## Classification and extraction

**Source:** [Arena Text, instruction-following rating](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)

Labelling and extraction depend on doing exactly what the prompt says. **Judgement:** this is a proxy. Artificial Analysis has a closer test, [AA-Paperclip](https://artificialanalysis.ai/evaluations/aa-paperclip), but it mostly covers dedicated decision models, not the ones here. The bar for basic is lower than for chat because the output is short and easy to check.

Cut-offs: frontier 1480, strong 1415, basic 1230.

| Model                 | Tier     | Score |
| --------------------- | -------- | ----- |
| Gemini 4 Carbon       | Frontier | 1547  |
| GPT-6.3 Astra         | Frontier | 1539  |
| Gemini 4 Neon         | Frontier | 1530  |
| Claude Opus 5.5       | Frontier | 1529  |
| Gemini 4 Hydrogen     | Frontier | 1514  |
| Claude Fable 5.2      | Frontier | 1488  |
| Claude Sonnet 5.5     | Frontier | 1483  |
| GLM-5.3               | Frontier | 1481  |
| GLM-5.3 Flash         | Strong   | 1478  |
| Kimi K3.1 Pro         | Strong   | 1471  |
| DeepSeek V4 Pro       | Strong   | 1448  |
| GPT-6.1 Terra         | Strong   | 1436  |
| GPT-6.2 Sol           | Strong   | 1424  |
| Gemini 3.5 Flash-Lite | Strong   | 1420  |
| Mistral Large 4       | Strong   | 1418  |
| Claude Haiku 5.5      | Basic    | 1408  |
| GPT-6 Luna            | Basic    | 1401  |
| gpt-oss-120b          | Basic    | 1318  |
| gpt-oss-20b           | Basic    | 1236  |

No score found, so never recommended here: Mistral Small 4, Ministral 3 (3B), DeepSeek V4.1 Flash.

## Summarisation

**Source:** [Arena Text, overall rating](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)

It measures how well a model writes. It does not measure whether a summary is faithful. **Judgement:** [Vectara's leaderboard](https://github.com/vectara/hallucination-leaderboard) does, but it has not tested most current models, so we use it only to exclude. It measured gpt-oss-120b inventing content in 14.2% of summaries, against 9.9% for Claude Opus 5.5 and 8.5% for GLM-5.3 Flash. We exclude gpt-oss-120b, and gpt-oss-20b with it because the smaller sibling is untested.

Cut-offs: frontier 1480, strong 1410, basic 1280.

| Model                 | Tier            | Score |
| --------------------- | --------------- | ----- |
| GPT-6.3 Astra         | Frontier        | 1546  |
| Gemini 4 Carbon       | Frontier        | 1538  |
| Gemini 4 Neon         | Frontier        | 1521  |
| Claude Opus 5.5       | Frontier        | 1511  |
| Gemini 4 Hydrogen     | Frontier        | 1507  |
| Claude Fable 5.2      | Frontier        | 1481  |
| GLM-5.3               | Strong          | 1475  |
| GLM-5.3 Flash         | Strong          | 1470  |
| Claude Sonnet 5.5     | Strong          | 1469  |
| Kimi K3.1 Pro         | Strong          | 1460  |
| DeepSeek V4 Pro       | Strong          | 1445  |
| Gemini 3.5 Flash-Lite | Strong          | 1435  |
| GPT-6.1 Terra         | Strong          | 1424  |
| Mistral Large 4       | Strong          | 1416  |
| GPT-6.2 Sol           | Strong          | 1415  |
| Claude Haiku 5.5      | Basic           | 1399  |
| GPT-6 Luna            | Basic           | 1389  |
| gpt-oss-120b          | Not recommended | 1365  |
| gpt-oss-20b           | Not recommended | 1288  |

No score found, so never recommended here: Mistral Small 4, Ministral 3 (3B), DeepSeek V4.1 Flash.

## Code generation

**Source:** [Arena WebDev, overall rating](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)

People judge working web apps built by two anonymous models. **Judgement:** it favours front-end work. A team writing back-end or systems code should test before switching.

Cut-offs: frontier 1730, strong 1605, basic 1500.

| Model                 | Tier            | Score |
| --------------------- | --------------- | ----- |
| GPT-6.3 Astra         | Frontier        | 1949  |
| Claude Opus 5.5       | Frontier        | 1818  |
| Claude Fable 5.2      | Frontier        | 1817  |
| Claude Sonnet 5.5     | Frontier        | 1771  |
| Gemini 4 Carbon       | Frontier        | 1758  |
| Gemini 4 Neon         | Frontier        | 1758  |
| GPT-6.2 Sol           | Frontier        | 1755  |
| DeepSeek V4.1 Flash   | Strong          | 1710  |
| Gemini 4 Hydrogen     | Strong          | 1701  |
| GPT-6.1 Terra         | Strong          | 1692  |
| Kimi K3.1 Pro         | Strong          | 1683  |
| GLM-5.3               | Strong          | 1622  |
| GLM-5.3 Flash         | Strong          | 1613  |
| Claude Haiku 5.5      | Basic           | 1595  |
| DeepSeek V4 Pro       | Basic           | 1582  |
| GPT-6 Luna            | Basic           | 1580  |
| Mistral Large 4       | Basic           | 1572  |
| Gemini 3.5 Flash-Lite | Not recommended | 1435  |

No score found, so never recommended here: Mistral Small 4, Ministral 3 (3B), gpt-oss-120b, gpt-oss-20b.

## RAG and Q&A

**Source:** [AA-Omniscience v1.1 index](https://artificialanalysis.ai/evaluations/omniscience)

It runs from -100 to 100, rewards correct answers, subtracts for wrong ones and does not punish "I don't know". Making things up is the failure that hurts most in Q&A. **Judgement:** it tests recall without documents, so a model given good documents will do better than its score suggests.

Cut-offs: frontier 38, strong 15, basic -20.

| Model                 | Tier            | Score |
| --------------------- | --------------- | ----- |
| Claude Fable 5.2      | Frontier        | 64    |
| Gemini 4 Neon         | Frontier        | 53.8  |
| Gemini 4 Carbon       | Frontier        | 46.8  |
| Gemini 4 Hydrogen     | Frontier        | 43.7  |
| GPT-6.3 Astra         | Frontier        | 40.6  |
| Claude Opus 5.5       | Frontier        | 39.8  |
| GPT-6.2 Sol           | Strong          | 34.2  |
| Kimi K3.1 Pro         | Strong          | 29.9  |
| GPT-6.1 Terra         | Strong          | 26.6  |
| Claude Sonnet 5.5     | Strong          | 18.7  |
| Gemini 3.5 Flash-Lite | Basic           | 6.9   |
| Claude Haiku 5.5      | Basic           | 4.2   |
| Mistral Large 4       | Basic           | 3.3   |
| GLM-5.3 Flash         | Basic           | 0.7   |
| DeepSeek V4.1 Flash   | Basic           | -0.5  |
| DeepSeek V4 Pro       | Basic           | -6.5  |
| GPT-6 Luna            | Basic           | -13.6 |
| Mistral Small 4       | Not recommended | -31   |
| gpt-oss-120b          | Not recommended | -46.4 |

No score found, so never recommended here: Ministral 3 (3B), gpt-oss-20b, GLM-5.3.

## Agentic and multi-step

**Source:** [AutomationBench-AA v1.5, percent of objectives completed](https://artificialanalysis.ai/evaluations/automationbench-aa)

Models complete multi-step jobs across simulated business apps, and breaking a rule costs them the credit. The bar for basic is 35%, because small errors multiply over many steps.

Cut-offs: frontier 65, strong 50, basic 35.

| Model                 | Tier            | Score |
| --------------------- | --------------- | ----- |
| Gemini 4 Neon         | Frontier        | 87.3  |
| Gemini 4 Hydrogen     | Frontier        | 78.6  |
| Gemini 4 Carbon       | Frontier        | 76.7  |
| DeepSeek V4.1 Flash   | Frontier        | 75.8  |
| Kimi K3.1 Pro         | Frontier        | 73.2  |
| GPT-6.3 Astra         | Frontier        | 71.3  |
| Claude Fable 5.2      | Frontier        | 68.6  |
| GPT-6.2 Sol           | Strong          | 64.7  |
| GPT-6.1 Terra         | Strong          | 56.8  |
| GLM-5.3 Flash         | Strong          | 54    |
| Claude Opus 5.5       | Strong          | 52.9  |
| Claude Sonnet 5.5     | Basic           | 49.6  |
| Mistral Large 4       | Basic           | 43.5  |
| DeepSeek V4 Pro       | Basic           | 39    |
| GPT-6 Luna            | Basic           | 35.4  |
| Gemini 3.5 Flash-Lite | Not recommended | 34.1  |
| Claude Haiku 5.5      | Not recommended | 28.2  |
| Mistral Small 4       | Not recommended | 0.6   |
| gpt-oss-120b          | Not recommended | 0     |

No score found, so never recommended here: Ministral 3 (3B), gpt-oss-20b, GLM-5.3.

**Changed on 2026-12-19.** Artificial Analysis moved this benchmark from version 1.0.6 to 1.5, which runs 100 private tasks three times each instead of 657 tasks once. We replaced every score and kept the cut-offs. Three models dropped a tier: GPT-6.2 Sol from frontier to strong, and Claude Sonnet 5.5 and Mistral Large 4 from strong to basic. **Judgement:** four models sit within one point of a line. GPT-6.2 Sol, Claude Sonnet 5.5 and Gemini 3.5 Flash-Lite just miss one, and GPT-6 Luna just clears one. Treat those four as close calls.
