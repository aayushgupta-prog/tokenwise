export type LeverId =
  "downgrade" | "routing" | "caching" | "batch" | "committed";

const SIZE = 10;
const PITCH = 13;
const COLUMNS = 6;

const isRepeated = (column: number) => column < 3;

/** Draws the same 18 tokens five ways, one per savings lever. */
export function LeverGlyph({ lever }: { lever: LeverId }) {
  const squares = Array.from({ length: COLUMNS * 3 }, (_, index) => {
    const column = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const small = lever === "downgrade" || (lever === "routing" && row > 0);
    const side = small ? 6 : SIZE;
    const offset = (SIZE - side) / 2;
    const hollow = lever === "caching" && isRepeated(column) && row > 0;
    const gap = lever === "batch" && column > 2 ? 12 : 0;
    const height = lever === "committed" ? side * 0.8 : side;

    return (
      <rect
        key={index}
        x={column * PITCH + offset + gap + 1}
        y={row * PITCH + offset + (side - height) + 1}
        width={side}
        height={height}
        rx={1.5}
        fill={hollow ? "none" : "var(--color-petrol)"}
        stroke="var(--color-petrol)"
        strokeWidth={hollow ? 1.25 : 0}
      />
    );
  });

  return (
    <svg
      viewBox="0 0 90 38"
      width="90"
      height="38"
      aria-hidden="true"
      focusable="false"
    >
      {squares}
    </svg>
  );
}
