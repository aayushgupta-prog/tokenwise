"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatFull } from "@/lib/format/number";
import { layoutRequestWall } from "@/lib/workload/request-wall";
import type { TokenParts } from "@/lib/workload/token-volume";
import { WallPainter } from "./wall-painter";

export const WALL_ROWS = 22;
const FALLBACK_COLUMNS = 96;

interface RequestWallProps {
  parts: TokenParts;
  cached: boolean;
  /** "sweep" for a change of scene, "direct" while a slider is dragged. */
  transition: "sweep" | "direct";
}

function bracketLabel(width: number): string | null {
  if (width > 220) return "Same text, every request";
  return width > 110 ? "Repeated" : null;
}

/**
 * Sample requests stacked in rows. The exact values are in the table beside
 * it, so the canvas itself is hidden from assistive technology.
 */
export function RequestWall({ parts, cached, transition }: RequestWallProps) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<WallPainter | null>(null);
  const [size, setSize] = useState<{ columns: number; pitch: number } | null>(
    null,
  );

  const columns = size?.columns ?? FALLBACK_COLUMNS;
  const wall = useMemo(
    () => layoutRequestWall(parts, { columns, rowCount: WALL_ROWS }),
    [parts, columns],
  );

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const pitch = height / WALL_ROWS;
      const next = { pitch, columns: Math.ceil(width / pitch) };
      setSize((previous) =>
        previous?.columns === next.columns && previous.pitch === next.pitch
          ? previous
          : next,
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      painter.current?.destroy();
      painter.current = null;
    };
  }, []);

  useEffect(() => {
    if (!canvas.current || !size) return;
    painter.current ??= new WallPainter(canvas.current);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    painter.current.show(
      { wall, cached, ...size },
      still ? "none" : transition,
    );
  }, [wall, cached, size, transition]);

  const prefixWidth = size ? wall.rows[0].repeatedInput * size.pitch - 2 : 0;
  const [hoverRow, setHoverRow] = useState<number | null>(null);

  /** Mouse only: picks the request under the pointer for the readout. */
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !size) return;
    const box = event.currentTarget.getBoundingClientRect();
    const row = Math.floor((event.clientY - box.top) / size.pitch);
    setHoverRow(row >= 0 && row < WALL_ROWS ? row : null);
  };

  return (
    <div>
      <div aria-hidden="true" className="h-9 overflow-hidden">
        {prefixWidth > 0 && (
          <div
            className="flex h-full items-center gap-3 text-sm font-medium whitespace-nowrap text-ink"
            style={{ width: prefixWidth }}
          >
            <span className="h-2.5 w-px shrink-0 bg-accent" />
            <span className="h-px flex-1 bg-accent/60" />
            {bracketLabel(prefixWidth)}
            <span className="h-px flex-1 bg-accent/60" />
            <span className="h-2.5 w-px shrink-0 bg-accent" />
          </div>
        )}
      </div>
      <div
        ref={frame}
        aria-hidden="true"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHoverRow(null)}
        className="relative h-[176px] overflow-hidden mask-b-from-55% sm:h-[308px] lg:mask-r-from-82%"
      >
        {size && hoverRow !== null && (
          <RowReadout
            row={hoverRow}
            pitch={size.pitch}
            repeatedTokens={parts.repeatedInput}
            cached={cached}
          />
        )}
        <canvas
          ref={canvas}
          className="absolute top-0 left-0"
          style={
            size
              ? {
                  width: size.columns * size.pitch,
                  height: WALL_ROWS * size.pitch,
                }
              : undefined
          }
        />
      </div>
      <p className="mt-3 text-sm text-faint">
        {WALL_ROWS} sample requests at your average size. One square is{" "}
        {wall.tokensPerSquare.toLocaleString("en-US")}{" "}
        {wall.tokensPerSquare === 1 ? "token" : "tokens"}. Lengths vary for
        illustration.
      </p>
    </div>
  );
}

interface RowReadoutProps {
  row: number;
  pitch: number;
  repeatedTokens: number;
  cached: boolean;
}

function billingOf(row: number, cached: boolean): string {
  if (!cached) return "sent and billed in full again";
  return row === 0 ? "written to the cache" : "read from the cache";
}

/**
 * Marks the request under the pointer and says what its repeated part is.
 * Only the repeated prefix is named: it is exact and identical on every row,
 * while the rest of each row is varied for illustration.
 */
function RowReadout({ row, pitch, repeatedTokens, cached }: RowReadoutProps) {
  const top = row * pitch;
  const below = row < WALL_ROWS / 2;
  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 z-10 border-y border-line-strong bg-white/[0.05]"
        style={{ top, height: pitch }}
      />
      <p
        className="pointer-events-none absolute left-2 z-20 rounded-control border border-white/10 bg-ground/85 px-2.5 py-1.5 text-label whitespace-nowrap text-ink shadow-lg backdrop-blur-md"
        style={{ top: below ? top + pitch + 6 : top - 36 }}
      >
        <span className="text-faint">Request {row + 1}:</span>{" "}
        <span data-figure>{formatFull(repeatedTokens)}</span> repeated tokens,{" "}
        {billingOf(row, cached)}
      </p>
    </>
  );
}
