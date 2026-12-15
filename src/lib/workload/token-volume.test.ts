import { describe, expect, it } from "vitest";
import { fitToSquares, measureTokenVolume } from "./token-volume";

const supportBot = {
  requestsPerMonth: 40_000,
  inputTokens: 2_400,
  outputTokens: 300,
  repeatedInputShare: 0.75,
};

describe("measureTokenVolume", () => {
  it("splits one request into repeated input, new input and output", () => {
    expect(measureTokenVolume(supportBot).perRequest).toEqual({
      repeatedInput: 1_800,
      newInput: 600,
      output: 300,
    });
  });

  it("scales each part by the number of requests", () => {
    expect(measureTokenVolume(supportBot).perMonth).toEqual({
      repeatedInput: 72_000_000,
      newInput: 24_000_000,
      output: 12_000_000,
    });
  });

  it("never loses a token to rounding when the share is uneven", () => {
    const { perRequest } = measureTokenVolume({
      ...supportBot,
      inputTokens: 1_001,
      repeatedInputShare: 0.333,
    });
    expect(perRequest.repeatedInput + perRequest.newInput).toBe(1_001);
  });

  it.each([
    ["a share above 1", { repeatedInputShare: 1.2 }],
    ["a negative volume", { requestsPerMonth: -1 }],
    ["a value that is not a number", { inputTokens: Number.NaN }],
  ])("rejects %s", (_name, override) => {
    expect(() => measureTokenVolume({ ...supportBot, ...override })).toThrow(
      RangeError,
    );
  });
});

describe("fitToSquares", () => {
  it("picks the smallest round scale that fits the board", () => {
    expect(
      fitToSquares({ repeatedInput: 1_800, newInput: 600, output: 300 }, 200),
    ).toEqual({
      tokensPerSquare: 20,
      squares: { repeatedInput: 90, newInput: 30, output: 15 },
    });
  });

  it("keeps a small but real part visible", () => {
    const { squares } = fitToSquares(
      { repeatedInput: 0, newInput: 50_000, output: 10 },
      200,
    );
    expect(squares.output).toBe(1);
    expect(squares.repeatedInput).toBe(0);
  });

  it("never draws more squares than the board holds", () => {
    const parts = { repeatedInput: 1, newInput: 3_998, output: 1 };
    const { squares } = fitToSquares(parts, 200);
    const drawn = squares.repeatedInput + squares.newInput + squares.output;
    expect(drawn).toBeLessThanOrEqual(200);
  });
});
