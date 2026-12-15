import { describe, expect, it } from "vitest";
import { layoutRequestWall } from "./request-wall";

const parts = { repeatedInput: 1_800, newInput: 600, output: 300 };

describe("layoutRequestWall", () => {
  it("draws the repeated prefix identically on every row", () => {
    const { rows } = layoutRequestWall(parts, { columns: 96, rowCount: 22 });
    expect(rows).toHaveLength(22);
    expect(new Set(rows.map((row) => row.repeatedInput)).size).toBe(1);
  });

  it("varies new input around the average without changing it", () => {
    const { rows, tokensPerSquare } = layoutRequestWall(parts, {
      columns: 96,
      rowCount: 22,
    });
    const mean = rows.reduce((sum, row) => sum + row.newInput, 0) / 22;
    expect(new Set(rows.map((row) => row.newInput)).size).toBeGreaterThan(3);
    expect(Math.abs(mean - parts.newInput / tokensPerSquare)).toBeLessThan(1);
  });

  it.each([24, 35, 60, 96, 140])(
    "fits every row into %i columns",
    (columns) => {
      const shapes = [
        parts,
        { repeatedInput: 0, newInput: 100_000, output: 8_000 },
        { repeatedInput: 95, newInput: 5, output: 10 },
      ];
      for (const shape of shapes) {
        const { rows } = layoutRequestWall(shape, { columns, rowCount: 22 });
        for (const row of rows) {
          expect(
            row.repeatedInput + row.newInput + row.output,
          ).toBeLessThanOrEqual(columns);
        }
      }
    },
  );

  it("leaves out a part that does not exist", () => {
    const { rows } = layoutRequestWall(
      { ...parts, repeatedInput: 0 },
      { columns: 96, rowCount: 4 },
    );
    expect(rows.every((row) => row.repeatedInput === 0)).toBe(true);
  });
});
