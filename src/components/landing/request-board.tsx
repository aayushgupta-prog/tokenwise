import type { SquareScale, TokenParts } from "@/lib/workload/token-volume";

export const BOARD_SIZE = 200;

export const partStyles: Record<
  keyof TokenParts,
  { label: string; fill: string }
> = {
  repeatedInput: { label: "Repeated input", fill: "bg-repeated" },
  newInput: { label: "New input", fill: "bg-fresh" },
  output: { label: "Output", fill: "bg-output" },
};

const partOrder = ["repeatedInput", "newInput", "output"] as const;

/**
 * One request drawn to scale. The board never changes size, so nothing below
 * it moves while a slider is dragged. Exact values sit in the table beside it,
 * which is why the squares are hidden from assistive technology.
 */
export function RequestBoard({ squares }: Pick<SquareScale, "squares">) {
  const fills = partOrder.flatMap((part) =>
    Array<string>(squares[part]).fill(partStyles[part].fill),
  );

  return (
    <div
      aria-hidden="true"
      className="deal-squares grid grid-cols-20 gap-[3px] sm:grid-cols-25 sm:gap-1"
    >
      {Array.from({ length: BOARD_SIZE }, (_, index) => (
        <span
          key={index}
          className={`aspect-square rounded-square transition-colors duration-150 ${fills[index] ?? "bg-petrol-deep/45"}`}
        />
      ))}
    </div>
  );
}
