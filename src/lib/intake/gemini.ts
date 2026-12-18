import { z } from "zod";
import type { ModelCall } from "./extract";
import { SYSTEM_PROMPT, userMessage } from "./prompt";
import { intakeOutputSchema } from "./validate";

const ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

const tokens = z.number().int().min(0);

/** The parts of Gemini's Interaction resource that are read. */
const interaction = z.object({
  status: z.string(),
  steps: z
    .array(
      z.object({
        type: z.string(),
        content: z
          .array(z.object({ type: z.string(), text: z.string().optional() }))
          .optional(),
      }),
    )
    .default([]),
  usage: z.object({
    total_input_tokens: tokens,
    total_output_tokens: tokens,
    total_thought_tokens: tokens.default(0),
    total_tool_use_tokens: tokens.default(0),
  }),
});

interface GeminiOptions {
  apiKey: string;
  modelId: string;
  maxOutputTokens: number;
  send?: typeof fetch;
  retryDelayMs?: number;
}

/**
 * One question to the Gemini API. It is asked again only after a 503, which
 * Gemini sends when it is too busy to start, so no answer is paid for twice.
 * The caller's signal limits both attempts together. Throws when there is no usage report to settle the spend with.
 */
export function geminiCall({
  apiKey,
  modelId,
  maxOutputTokens,
  send = fetch,
  retryDelayMs = 1_000,
}: GeminiOptions): ModelCall {
  return async (description, signal) => {
    const request: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        model: modelId,
        system_instruction: SYSTEM_PROMPT,
        input: userMessage(description),
        // Without this, Google keeps the request for later retrieval.
        store: false,
        generation_config: {
          thinking_level: "low",
          max_output_tokens: maxOutputTokens,
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: z.toJSONSchema(intakeOutputSchema),
        },
      }),
      signal,
    };
    let response = await send(ENDPOINT, request);
    if (response.status === 503) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      response = await send(ENDPOINT, request);
    }
    if (!response.ok) {
      console.error(
        `Gemini answered ${response.status}: ${await errorMessage(response)}`,
      );
      throw new Error(`Gemini answered ${response.status}`);
    }

    const parsed = interaction.safeParse(await response.json());
    if (!parsed.success) {
      const problem = `Gemini reply not understood at ${parsed.error.issues[0].path.join(".")}`;
      console.error(problem);
      throw new Error(problem);
    }
    const { status, steps, usage } = parsed.data;
    return {
      // A reply that was refused or cut off is not usable output.
      output: status === "completed" ? readJson(steps) : null,
      usage: {
        inputTokens: usage.total_input_tokens + usage.total_tool_use_tokens,
        // Gemini bills thinking at the output price but counts it apart.
        outputTokens: usage.total_output_tokens + usage.total_thought_tokens,
      },
    };
  };
}

function readJson(steps: z.infer<typeof interaction>["steps"]): unknown {
  const text = steps
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => part.text ?? "")
    .join("");
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: unknown } };
    return String(body.error?.message ?? "no message").slice(0, 300);
  } catch {
    return "no message";
  }
}
