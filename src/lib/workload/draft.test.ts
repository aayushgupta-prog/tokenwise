import { describe, expect, it } from "vitest";
import {
  MAX_LINES,
  editLine,
  emptyDraft,
  emptyLine,
  parseAmount,
  restoreDraft,
  setModel,
  validateDraft,
  type DraftLine,
} from "./draft";

function filled(overrides: Partial<DraftLine> = {}): DraftLine {
  return {
    ...emptyLine("a"),
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    task: "chat",
    quality: "good-enough",
    requestsPerMonth: "40,000",
    inputTokens: "3000",
    outputTokens: "400",
    repeatedInputPercent: "70",
    deferrablePercent: "0",
    cachesToday: true,
    batchesToday: false,
    ...overrides,
  };
}

describe("parseAmount", () => {
  it.each([
    ["40000", 40_000],
    ["40,000", 40_000],
    [" 1 200 ", 1_200],
    ["40k", 40_000],
    ["2.5M", 2_500_000],
    ["0.5", 0.5],
  ])("reads %j as %d", (text, value) => {
    expect(parseAmount(text)).toBe(value);
  });

  it.each(["", "abc", "-5", "1e5", "12..5", "k"])("rejects %j", (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});

describe("validateDraft", () => {
  it("turns a complete draft into engine lines with shares from 0 to 1", () => {
    const result = validateDraft({ ...emptyDraft(), lines: [filled()] });
    expect(result).toEqual({
      ok: true,
      lines: [
        {
          modelId: "gpt-6.3-astra",
          task: "chat",
          quality: "good-enough",
          requestsPerMonth: 40_000,
          inputTokens: 3_000,
          outputTokens: 400,
          repeatedInputShare: 0.7,
          deferrableShare: 0,
          cachesToday: true,
          batchesToday: false,
        },
      ],
    });
  });

  it("names every missing or impossible field, per line", () => {
    const result = validateDraft({
      ...emptyDraft(),
      lines: [
        filled({ id: "x", modelId: "", requestsPerMonth: "" }),
        filled({ id: "y", repeatedInputPercent: "120", outputTokens: "0" }),
      ],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors.x).sort()).toEqual([
      "modelId",
      "requestsPerMonth",
    ]);
    expect(Object.keys(result.errors.y).sort()).toEqual([
      "outputTokens",
      "repeatedInputPercent",
    ]);
  });

  it("rejects fractions of a request or token", () => {
    const result = validateDraft({
      ...emptyDraft(),
      lines: [filled({ requestsPerMonth: "10.5", inputTokens: "99.9" })],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors.a).sort()).toEqual([
      "inputTokens",
      "requestsPerMonth",
    ]);
  });

  it("rejects a request larger than the model's context window", () => {
    const result = validateDraft({
      ...emptyDraft(),
      lines: [filled({ modelId: "gpt-4o", inputTokens: "200000" })],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.a.inputTokens).toMatch(/context window/);
  });

  it("needs at least one line", () => {
    const result = validateDraft({ ...emptyDraft(), lines: [] });
    expect(result.ok).toBe(false);
  });
});

describe("restoreDraft", () => {
  it("returns what was saved", () => {
    const draft = { description: "a support bot", lines: [filled()] };
    expect(restoreDraft(JSON.stringify(draft))).toEqual(draft);
  });

  it.each([null, "", "not json", "{}", '{"lines":"x"}', "[]"])(
    "starts fresh from %j",
    (raw) => {
      expect(restoreDraft(raw)).toEqual(emptyDraft());
    },
  );

  it("clears a model the catalogue no longer has, keeping the rest", () => {
    const draft = { description: "", lines: [filled({ modelId: "gpt-0" })] };
    const restored = restoreDraft(JSON.stringify(draft));
    expect(restored.lines[0]).toEqual(filled({ modelId: "" }));
  });

  it(`keeps no more than ${MAX_LINES} lines`, () => {
    const lines = Array.from({ length: MAX_LINES + 3 }, (_, i) =>
      filled({ id: String(i) }),
    );
    const restored = restoreDraft(JSON.stringify({ description: "", lines }));
    expect(restored.lines).toHaveLength(MAX_LINES);
  });
});

describe("editing a line", () => {
  it("removes the inferred mark from a field the visitor changes", () => {
    const line = filled({ inferred: ["inputTokens", "outputTokens"] });
    const edited = editLine(line, { inputTokens: "2500" });
    expect(edited.inputTokens).toBe("2500");
    expect(edited.inferred).toEqual(["outputTokens"]);
  });

  it("assumes caching is on when the new model's provider caches automatically", () => {
    expect(
      setModel(filled({ cachesToday: false }), "gpt-6-luna").cachesToday,
    ).toBe(true);
    expect(
      setModel(filled({ cachesToday: true }), "claude-haiku-5-5").cachesToday,
    ).toBe(false);
  });
});
