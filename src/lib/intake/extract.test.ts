import { describe, expect, it } from "vitest";
import { extractWorkload, type ModelCall } from "./extract";

const usage = { inputTokens: 1_000, outputTokens: 300 };
const line = {
  label: "Support bot",
  modelId: "gpt-5.5",
  task: "chat",
  quality: "good-enough",
  requestsPerMonth: 40_000,
  inputTokens: 3_000,
  outputTokens: 400,
  repeatedInputPercent: 70,
  deferrablePercent: 0,
  cachesToday: true,
  batchesToday: false,
  stated: ["modelId"],
};

const answering =
  (output: unknown): ModelCall =>
  async () => ({ output, usage });

describe("extractWorkload", () => {
  it("returns checked lines and the tokens used", async () => {
    const result = await extractWorkload(
      "a bot",
      answering({ lines: [line] }),
      {
        timeoutMs: 1_000,
      },
    );
    expect(result).toMatchObject({ ok: true, usage });
    if (result.ok) expect(result.lines).toHaveLength(1);
  });

  it("marks a number the description never gave as a guess", async () => {
    const claimed = { ...line, stated: ["modelId", "requestsPerMonth"] };
    const result = await extractWorkload(
      "a GPT-5.5 bot with 10k chats a month",
      answering({ lines: [claimed] }),
      { timeoutMs: 1_000 },
    );
    if (!result.ok) throw new Error(result.reason);
    expect(result.lines[0].stated).toEqual(["modelId"]);
  });

  it("reports invalid output, keeping the tokens it cost", async () => {
    const result = await extractWorkload(
      "a bot",
      answering({ lines: [{ ...line, requestsPerMonth: -3 }] }),
      { timeoutMs: 1_000 },
    );
    expect(result).toMatchObject({ ok: false, reason: "invalid", usage });
  });

  it("tells a description with no workload apart from broken output", async () => {
    const result = await extractWorkload("hello", answering({ lines: [] }), {
      timeoutMs: 1_000,
    });
    expect(result).toMatchObject({ ok: false, reason: "no-workload" });
  });

  it("reports a failed call", async () => {
    const failing: ModelCall = async () => {
      throw new Error("503 from provider");
    };
    const result = await extractWorkload("a bot", failing, {
      timeoutMs: 1_000,
    });
    expect(result).toEqual({ ok: false, reason: "unavailable", usage: null });
  });

  it("gives up after the timeout and cancels the call", async () => {
    let cancelled = false;
    const slow: ModelCall = (_, signal) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => {
          cancelled = true;
          reject(new Error("aborted"));
        });
      });
    const started = Date.now();
    const result = await extractWorkload("a bot", slow, { timeoutMs: 20 });
    expect(result).toEqual({ ok: false, reason: "timeout", usage: null });
    expect(cancelled).toBe(true);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it("times out even when the call ignores cancellation", async () => {
    const stuck: ModelCall = () => new Promise(() => {});
    const result = await extractWorkload("a bot", stuck, { timeoutMs: 20 });
    expect(result).toMatchObject({ ok: false, reason: "timeout" });
  });
});
