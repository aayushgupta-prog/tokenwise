"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

  return (
    <div>
      <div aria-hidden="true" className="h-9 overflow-hidden">
        {prefixWidth > 0 && (
          <div
            className="flex h-full items-center gap-3 text-sm font-medium whitespace-nowrap text-mint-bright"
            style={{ width: prefixWidth }}
          >
            <span className="h-2.5 w-px shrink-0 bg-mint" />
            <span className="h-px flex-1 bg-mint/60" />
            {bracketLabel(prefixWidth)}
            <span className="h-px flex-1 bg-mint/60" />
            <span className="h-2.5 w-px shrink-0 bg-mint" />
          </div>
        )}
      </div>
      <div
        ref={frame}
        aria-hidden="true"
        className="relative h-[176px] overflow-hidden mask-b-from-55% sm:h-[308px] lg:mask-r-from-82%"
      >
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
      <p className="mt-3 pr-(--gutter) text-sm lg:pr-0 text-faint">
        {WALL_ROWS} sample requests at your average size. One square is{" "}
        {wall.tokensPerSquare.toLocaleString("en-US")}{" "}
        {wall.tokensPerSquare === 1 ? "token" : "tokens"}. Lengths vary for
        illustration.
      </p>
    </div>
  );
}
