import { afterEach, describe, expect, it, vi } from "vitest";
import { geminiCall } from "./gemini";
import { SYSTEM_PROMPT } from "./prompt";

/** The shape documented for POST /v1beta/interactions. */
function reply(text: string, overrides: object = {}) {
  return {
    status: "completed",
    steps: [
      { type: "thought", summary: [] },
      { type: "model_output", content: [{ type: "text", text }] },
    ],
    usage: {
      total_input_tokens: 1_000,
      total_output_tokens: 200,
      total_thought_tokens: 50,
      total_tool_use_tokens: 0,
    },
    ...overrides,
  };
}

const options = {
  apiKey: "test-key",
  modelId: "gemini-3.5-flash-lite",
  maxOutputTokens: 4_096,
};

function setUp(body: unknown, status = 200) {
  const send = vi.fn<typeof fetch>(async () => Response.json(body, { status }));
  const call = geminiCall({ ...options, send, retryDelayMs: 0 });
  return { send, run: () => call("a bot", new AbortController().signal) };
}

afterEach(() => vi.restoreAllMocks());

describe("geminiCall", () => {
  it("returns the parsed JSON, and bills thinking as output", async () => {
    const { run } = setUp(reply('{"lines":[]}'));
    expect(await run()).toEqual({
      output: { lines: [] },
      usage: { inputTokens: 1_000, outputTokens: 250 },
    });
  });

  it("asks for schema-shaped JSON, capped output and no stored copy", async () => {
    const { run, send } = setUp(reply('{"lines":[]}'));
    await run();
    const [url, init] = send.mock.calls[0];
    expect(String(url)).not.toContain("test-key");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("test-key");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      model: "gemini-3.5-flash-lite",
      system_instruction: SYSTEM_PROMPT,
      store: false,
      generation_config: { thinking_level: "low", max_output_tokens: 4_096 },
      response_format: { type: "text", mime_type: "application/json" },
    });
    expect(body.input).toContain("a bot");
    expect(body.response_format.schema.required).toEqual(["lines"]);
  });

  it("uses nothing from a reply that was cut off, but reports its tokens", async () => {
    const { run } = setUp(reply('{"lines":[]}', { status: "incomplete" }));
    expect(await run()).toEqual({
      output: null,
      usage: { inputTokens: 1_000, outputTokens: 250 },
    });
  });

  it("uses nothing from a reply that is not JSON", async () => {
    const { run } = setUp(reply("Sure! Here you go"));
    expect((await run()).output).toBeNull();
  });

  it("fails when the usage is missing, so the whole reservation stands", async () => {
    const { run } = setUp(reply('{"lines":[]}', { usage: undefined }));
    await expect(run()).rejects.toThrow("usage");
  });

  it("fails on an HTTP error and logs the cause without the key", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { run, send } = setUp({ error: { message: "Quota exceeded" } }, 429);
    await expect(run()).rejects.toThrow("429");
    expect(send).toHaveBeenCalledTimes(1);
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).toContain("Quota exceeded");
    expect(logged).not.toContain("test-key");
  });

  it("tries once more when Gemini is too busy to answer", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(Response.json(reply('{"lines":[]}')));
    const call = geminiCall({ ...options, send, retryDelayMs: 0 });
    const { output } = await call("a bot", new AbortController().signal);
    expect(output).toEqual({ lines: [] });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("gives up after the second busy answer", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { run, send } = setUp({}, 503);
    await expect(run()).rejects.toThrow("503");
    expect(send).toHaveBeenCalledTimes(2);
  });
});
