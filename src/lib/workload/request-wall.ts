import { fitToSquares, type TokenParts } from "./token-volume";

export interface RequestWall {
  tokensPerSquare: number;
  /** One entry per request, measured in squares. */
  rows: TokenParts[];
}

interface WallSize {
  columns: number;
  rowCount: number;
}

/**
 * How far each pair of rows strays from the average. Row n is longer by this
 * share and row n + 1 is shorter by the same share, so the average holds.
 */
const SPREAD = [0.12, 0.34, 0.05, 0.22, 0.29, 0.09, 0.38, 0.17, 0.26, 0.03];
const MAX_SPREAD = Math.max(...SPREAD);

function vary(squares: number, share: number): number {
  return squares === 0 ? 0 : Math.max(1, Math.round(squares * (1 + share)));
}

/**
 * Lays out sample requests of one workload as rows of squares. The repeated
 * prefix is the same on every row, because that is what "repeated" means. New
 * input and output vary around the average, because real requests do.
 */
export function layoutRequestWall(
  parts: TokenParts,
  { columns, rowCount }: WallSize,
): RequestWall {
  const longestAverageRow = Math.floor((columns - 2) / (1 + MAX_SPREAD));
  const { tokensPerSquare, squares } = fitToSquares(parts, longestAverageRow);

  const rows = Array.from({ length: rowCount }, (_, row): TokenParts => {
    const pair = Math.floor(row / 2);
    const direction = row % 2 === 0 ? 1 : -1;
    return {
      repeatedInput: squares.repeatedInput,
      newInput: vary(
        squares.newInput,
        direction * SPREAD[pair % SPREAD.length],
      ),
      output: vary(
        squares.output,
        -direction * SPREAD[(pair + 3) % SPREAD.length],
      ),
    };
  });

  return { tokensPerSquare, rows };
}
