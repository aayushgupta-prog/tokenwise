import { describe, expect, it } from "vitest";
import { confirmStated } from "./stated";
import type { IntakeLine } from "./validate";

const line: IntakeLine = {
  label: "Code review",
  modelId: "claude-sonnet-5-5",
  task: "code",
  quality: "good-enough",
  requestsPerMonth: 12_000,
  inputTokens: 8_000,
  outputTokens: 900,
  repeatedInputPercent: 60,
  deferrablePercent: 0,
  cachesToday: true,
  batchesToday: false,
  stated: [
    "modelId",
    "requestsPerMonth",
    "inputTokens",
    "outputTokens",
    "repeatedInputPercent",
    "deferrablePercent",
    "cachesToday",
  ],
};
const text =
  "Claude Sonnet 5.5 for code review: 12,000 requests a month, 8,000 input tokens and 900 output tokens each, nothing can wait, 60% of the prompt is identical.";

const statedFor = (changes: Partial<IntakeLine>, description: string) =>
  confirmStated([{ ...line, ...changes }], description)[0].stated;

describe("confirmStated", () => {
  it("keeps every value the description gives", () => {
    expect(statedFor({}, text)).toEqual(line.stated);
  });

  it("turns a misread number into a guess (900 came back as 9,000)", () => {
    const stated = statedFor({ outputTokens: 9_000 }, text);
    expect(stated).not.toContain("outputTokens");
    expect(stated).toContain("inputTokens");
  });

  it("turns a calculated number into a guess (40k chats, 4 calls each)", () => {
    expect(
      statedFor({ requestsPerMonth: 160_000 }, "about 40k chats a month"),
    ).not.toContain("requestsPerMonth");
  });

  it.each(["40k chats a month", "40k support conversations a month"])(
    "does not take %s for a count of requests",
    (description) => {
      expect(
        statedFor({ requestsPerMonth: 40_000 }, description),
      ).not.toContain("requestsPerMonth");
    },
  );

  it.each([
    ["40k requests", 40_000],
    ["1.5 million requests", 1_500_000],
    ["2M requests", 2_000_000],
    ["2 lakh requests", 200_000],
    ["1 crore requests", 10_000_000],
    ["12000 requests", 12_000],
    ["2,00,000 requests", 200_000],
  ])("reads %s", (description, requestsPerMonth) => {
    expect(statedFor({ requestsPerMonth }, description)).toContain(
      "requestsPerMonth",
    );
  });

  it("does not read the start of a word as a multiplier", () => {
    expect(
      statedFor({ requestsPerMonth: 5_000_000 }, "5 messages"),
    ).not.toContain("requestsPerMonth");
  });

  it("accepts none or all of something said in words", () => {
    expect(
      statedFor({ deferrablePercent: 100 }, "everything can wait"),
    ).toContain("deferrablePercent");
  });
});
