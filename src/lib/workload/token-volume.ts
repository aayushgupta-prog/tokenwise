/** The shape of one workload: how often a request runs and what it carries. */
export interface RequestShape {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  /** Share of the input that is identical on every request, from 0 to 1. */
  repeatedInputShare: number;
}

/** Tokens split by how providers bill them. */
export interface TokenParts {
  repeatedInput: number;
  newInput: number;
  output: number;
}

export interface TokenVolume {
  perRequest: TokenParts;
  perMonth: TokenParts;
}

export interface SquareScale {
  tokensPerSquare: number;
  squares: TokenParts;
}

function assertCount(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be zero or more, got ${value}`);
  }
}

export function sumParts(parts: TokenParts): number {
  return parts.repeatedInput + parts.newInput + parts.output;
}

export function measureTokenVolume(shape: RequestShape): TokenVolume {
  const { requestsPerMonth, inputTokens, outputTokens, repeatedInputShare } =
    shape;
  assertCount(requestsPerMonth, "requestsPerMonth");
  assertCount(inputTokens, "inputTokens");
  assertCount(outputTokens, "outputTokens");
  assertCount(repeatedInputShare, "repeatedInputShare");
  if (repeatedInputShare > 1) {
    throw new RangeError(
      `repeatedInputShare must be between 0 and 1, got ${repeatedInputShare}`,
    );
  }

  const repeatedInput = Math.round(inputTokens * repeatedInputShare);
  const perRequest: TokenParts = {
    repeatedInput,
    newInput: inputTokens - repeatedInput,
    output: outputTokens,
  };

  return {
    perRequest,
    perMonth: {
      repeatedInput: perRequest.repeatedInput * requestsPerMonth,
      newInput: perRequest.newInput * requestsPerMonth,
      output: perRequest.output * requestsPerMonth,
    },
  };
}

/** Yields 1 to 9, then 10 to 90 ... so a square always stands for a round number. */
function* roundScales(): Generator<number> {
  for (let magnitude = 1; ; magnitude *= 10) {
    for (let digit = 1; digit <= 9; digit++) yield digit * magnitude;
  }
}

/**
 * Finds the finest round scale at which a request fits on a board of squares.
 * Parts round up, so a part that exists is always visible.
 */
export function fitToSquares(
  parts: TokenParts,
  boardSize: number,
): SquareScale {
  if (boardSize < 3) {
    throw new RangeError("boardSize must hold at least one square per part");
  }

  for (const tokensPerSquare of roundScales()) {
    const squares: TokenParts = {
      repeatedInput: Math.ceil(parts.repeatedInput / tokensPerSquare),
      newInput: Math.ceil(parts.newInput / tokensPerSquare),
      output: Math.ceil(parts.output / tokensPerSquare),
    };
    if (sumParts(squares) <= boardSize) return { tokensPerSquare, squares };
  }
  throw new Error("unreachable: the scale grows without bound");
}
