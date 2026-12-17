# Pricing sources

Every price the cost engine uses, read from the provider's own page. All prices are US dollars at the
standard, pay-as-you-go tier. `src/lib/catalogue/models.ts` holds the same figures, and a test fails
if a model's price there does not match its line here.

## OpenAI

- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-5.5: input $5 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-5.4 mini: input $0.75 / output $4.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-4.1: input $2 / output $8 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-4o: input $2.5 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- GPT-4o mini: input $0.15 / output $0.6 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching, GPT-6.3 Astra: write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching, GPT-6.2 Sol: write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching, GPT-6.1 Terra: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching, GPT-6 Luna: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching, older models (read only, no write charge listed): GPT-5.5 $0.5, GPT-5.4 mini $0.075, GPT-4.1 $0.5, GPT-4o $1.25, GPT-4o mini $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Caching rules: 1,024-token minimum and 30-minute default lifetime from GPT-5.6 on; older models typically keep entries for 5 to 10 idle minutes — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Batch: half the standard rate within 24 hours, including cached rates except on GPT-4.1, GPT-4o and GPT-4o mini, which list none — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Long context: above 272,000 input tokens, input and cache rates double and output costs 1.5 times as much, for the whole request — https://developers.openai.com/api/docs/models/gpt-6.2-sol — checked 2026-12-16

## Anthropic

- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens, up to 100,000 input tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Opus 4.6: input $5 / output $25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Fable 5.2: write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Opus 5.5: write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Sonnet 5.5: write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Haiku 5.5: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Opus 4.6: write $6.25 / read $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Sonnet 4.6: write $3.75 / read $0.3 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching, Claude Haiku 4.5: write $1.25 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Caching rules: writes above are for the 5-minute lifetime. The minimum prefix is 512 tokens on the 5.x models listed, 1,024 on Sonnet 4.6, and 4,096 on Opus 4.6 and Haiku 4.5 — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-16
- Batch: half price on input and output, and the cache discounts stack with it — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Long context, Claude Haiku 5.5: above 100,000 input tokens, input $0.5 / output $2.5, cache write $0.625 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google

- Gemini 4 Carbon: input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 4 Neon: input $3 / output $15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 4 Hydrogen: input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 3.1 Pro Preview: input $2 / output $12 per 1M tokens, up to 200,000 input tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 3.1 Flash-Lite: input $0.25 / output $1.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Prompt caching (read only, no write charge today): Carbon $0.2, Neon $0.15, Hydrogen $0.075, 3.5 Flash-Lite $0.03, 3.1 Pro Preview $0.2, 3.1 Flash-Lite $0.025 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Caching rules: 4,096 input tokens minimum on Gemini 3 and 4, with no guaranteed lifetime. We price automatic (implicit) caching, which has no storage fee; the hourly storage price Google lists is for explicit caches — https://aistudio.google.com/docs/caching — checked 2026-12-16
- Batch: half price, including cached input. On 3.1 Pro Preview, cache hits stay at the standard cached rate — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Long context, Gemini 3.1 Pro Preview: above 200,000 input tokens, input $4 / output $18, cache read $0.4 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Announced change: from 2027-01-12, cache writes on Gemini 4 models will cost 1.25 times the input rate. Not applied yet — https://aistudio.google.com/docs/caching — checked 2026-12-16

## Mistral

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Ministral 3 (3B): input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Prompt caching, Mistral Large 4: read $0.07 per 1M tokens, no write charge listed. No cached price is listed for the other two, so none is assumed — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Caching rules: matches in blocks of 64 tokens — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-16
- Batch: half price — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-16
- Conflict found: the FAQ at https://mistral.ai/pricing/ gives "Mistral Large" as $0.5 / $1.5. We use the API price table, which names the exact model — checked 2026-12-16

## DeepSeek

- DeepSeek V4 Pro: off-peak input $0.66 / output $1.98 per 1M tokens, peak input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- DeepSeek V4.1 Flash: off-peak input $0.15 / output $0.6 per 1M tokens, peak input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching (read only, no write charge listed): V4 Pro $0.022 off-peak and $0.044 peak, V4.1 Flash $0.003 off-peak and $0.006 peak per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Peak hours: 01:00–04:00 and 06:00–10:00 UTC, Monday to Friday, except Chinese public holidays — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Caching rules: on by default, best effort, entries last a few hours to a few days — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-16

## Groq

- gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-16
- Prompt caching: 50% off cached input, no write charge. Entries expire after 2 hours without use. The minimum is 128 to 1,024 tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-16
- Batch: half price, and it does not stack with the cache discount — https://console.groq.com/docs/batch — checked 2026-12-16

## Together AI

- Kimi K3.1 Pro: input $2 / output $10 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- GLM-5.3: input $1.26 / output $3.96 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- GLM-5.3 Flash: input $0.15 / output $0.5 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- Prompt caching (read only): Kimi K3.1 Pro $0.2, GLM-5.3 $0.234, GLM-5.3 Flash $0.03 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- Caching rules: entries last about an hour, best effort, and the minimum varies by model — https://docs.together.ai/docs/inference/chat/prompt-caching — checked 2026-12-16
- Batch: no discount on chat models. Only two speech models are discounted — https://docs.together.ai/docs/inference/batch/overview — checked 2026-12-16

## Which providers cache without being asked

The form assumes caching is already in a visitor's bill when their provider caches automatically, so
that saving is not offered back to them. The visitor can change it. Each page below was read on
2026-12-17 from the copy saved on 2026-12-16.

- OpenAI: automatic. "Prompt caching is enabled by default for supported OpenAI models" — https://developers.openai.com/api/docs/guides/prompt-caching
- Anthropic: not automatic. A request must include `cache_control` — https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Google: automatic for implicit caching, which is the kind we price — https://aistudio.google.com/docs/caching
- Mistral: not automatic. Requests opt in with `prompt_cache_key` — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching
- DeepSeek: automatic, on by default for all users — https://api-docs.deepseek.com/guides/kv_cache
- Groq: automatic for requests that share a prefix — https://console.groq.com/docs/prompt-caching
- Together AI: automatic, with no setting to turn it on — https://docs.together.ai/docs/inference/chat/prompt-caching

## How we turn published prices into engine prices

- **DeepSeek is blended.** Traffic is assumed to be even across the week, so 35 of 168 hours are billed
  at the peak rate: 1.208 times the off-peak price. Work that can wait is priced fully off-peak. That is
  our stand-in for a batch discount, because DeepSeek lists no batch API.
- **Older OpenAI models** are assumed to share the 1,024-token cache minimum. OpenAI says theirs varies
  with request settings.
- **Undocumented minimums are set high.** Where a provider does not state the shortest prefix it will
  cache (DeepSeek, Together), we use 4,096 tokens, the strictest among the others.
- **Undocumented lifetimes are set short.** Google and Mistral promise no cache lifetime, so we assume
  5 minutes.

## What is not included

- Gemini 3.8 Flash and 3.6 Flash, because their prices double on 2027-01-01. A yearly saving based on
  today's price would be wrong within weeks.
- Llama on Groq. Groq now lists Llama 3.1 8B and 3.3 70B as "Contact Sales", with no public price.
- A third DeepSeek or Groq model. DeepSeek sells two. Groq's third priced text model is a preview that
  Groq says not to use in production.
- Regional, priority and fast tiers, tool calls, images, audio, and taxes.
