import { describe, expect, it } from "vitest";
import { linesFromIntake, readIntakeOutput } from "./validate";

const supportBot = {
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
  stated: ["modelId", "task", "requestsPerMonth"],
};

const tagging = {
  ...supportBot,
  label: "Nightly ticket tagging",
  task: "classification",
  requestsPerMonth: 200_000,
  inputTokens: 600,
  outputTokens: 20,
  deferrablePercent: 100,
  stated: ["requestsPerMonth", "deferrablePercent", "task"],
};

describe("readIntakeOutput", () => {
  it("accepts output that matches the schema", () => {
    const result = readIntakeOutput({ lines: [supportBot, tagging] });
    expect(result.ok).toBe(true);
  });

  it.each([
    ["no object at all", null],
    ["a string", "here are your lines"],
    ["no lines", { lines: [] }],
    [
      "a model we do not price",
      { lines: [{ ...supportBot, modelId: "gpt-0" }] },
    ],
    ["an unknown task", { lines: [{ ...supportBot, task: "poetry" }] }],
    ["a negative volume", { lines: [{ ...supportBot, requestsPerMonth: -1 }] }],
    [
      "a share above 100%",
      { lines: [{ ...supportBot, repeatedInputPercent: 140 }] },
    ],
    ["fractional tokens", { lines: [{ ...supportBot, inputTokens: 12.5 }] }],
    [
      "a missing field",
      { lines: [{ ...supportBot, outputTokens: undefined }] },
    ],
    ["too many lines", { lines: Array.from({ length: 11 }, () => supportBot) }],
    [
      "a request larger than the context window",
      { lines: [{ ...supportBot, modelId: "gpt-4o", inputTokens: 500_000 }] },
    ],
  ])("rejects %s", (_, output) => {
    expect(readIntakeOutput(output).ok).toBe(false);
  });
});

describe("linesFromIntake", () => {
  it("marks every field the description did not state as inferred", () => {
    const result = readIntakeOutput({ lines: [supportBot] });
    if (!result.ok) throw new Error("fixture should be valid");
    const [line] = linesFromIntake(result.lines, () => "id-1");
    expect(line).toMatchObject({
      id: "id-1",
      label: "Support bot",
      modelId: "gpt-5.5",
      requestsPerMonth: "40000",
      repeatedInputPercent: "70",
    });
    expect(line.inferred.sort()).toEqual(
      [
        "quality",
        "inputTokens",
        "outputTokens",
        "repeatedInputPercent",
        "deferrablePercent",
        "cachesToday",
        "batchesToday",
      ].sort(),
    );
  });

  it("uses the provider's caching default unless caching was described", () => {
    const read = readIntakeOutput({
      lines: [
        { ...supportBot, modelId: "gpt-6-luna", cachesToday: false },
        { ...supportBot, modelId: "claude-haiku-5-5", cachesToday: true },
        {
          ...supportBot,
          modelId: "claude-haiku-5-5",
          cachesToday: true,
          stated: ["cachesToday"],
        },
      ],
    });
    if (!read.ok) throw new Error("fixture should be valid");
    const lines = linesFromIntake(read.lines, () => "id");
    expect(lines.map((line) => line.cachesToday)).toEqual([true, false, true]);
  });
});
