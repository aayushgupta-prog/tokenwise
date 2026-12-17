"use client";

import { animate } from "animejs/animation";
import { stagger } from "animejs/utils";
import { useRef } from "react";
import { easeOut, useAnimeScope } from "@/components/motion/anime";
import type { WorkloadReport } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format/money";
import { leverRows } from "@/lib/report/explain";

interface Bar {
  key: string;
  label: string;
  /** Left edge and width, as shares of today's bill. */
  start: number;
  width: number;
  value: string;
  kind: "total" | "saving" | "result" | "none";
}

const barColour: Record<Bar["kind"], string> = {
  total: "bg-output/80",
  saving: "bg-mint",
  result: "bg-mint/35 ring-1 ring-mint/60 ring-inset",
  none: "",
};

/**
 * A waterfall drawn as rows: today's bill, what each lever takes off in the
 * engine's order, and what is left. The bars are decoration: every row says
 * its figure in words, so it reads the same without them.
 */
export function LeverChart({ report }: { report: WorkloadReport }) {
  const root = useRef<HTMLDivElement>(null);
  const scale = report.currentCost || 1;

  const bars: Bar[] = [
    {
      key: "today",
      label: "Today's bill",
      start: 0,
      width: 1,
      value: formatUsd(report.currentCost),
      kind: "total",
    },
    ...leverRows(report).map((row): Bar => ({
      key: row.lever,
      label: row.name,
      start: row.to / scale,
      width: row.saving / scale,
      value: row.saving > 0 ? `−${formatUsd(row.saving)}` : "No saving",
      kind: row.saving > 0 ? "saving" : "none",
    })),
    {
      key: "after",
      label: "After changes",
      start: 0,
      width: report.optimisedCost / scale,
      value: formatUsd(report.optimisedCost),
      kind: "result",
    },
  ];

  // Bars grow in order, so the eye follows the bill down step by step.
  useAnimeScope(
    root,
    (reduced) => {
      if (reduced) return;
      animate("[data-bar]", {
        scaleX: [0, 1],
        duration: 700,
        delay: stagger(110, { start: 150 }),
        ease: easeOut,
      });
    },
    [report],
  );

  return (
    <div ref={root}>
      <ol aria-label="How each change lowers the monthly bill, in the order applied">
        {bars.map((bar) => (
          <li
            key={bar.key}
            className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-t py-3 sm:grid-cols-[10rem_1fr_7rem] ${bar.kind === "result" ? "border-line-strong" : "border-line"}`}
          >
            <span
              className={`text-[0.9375rem] font-medium ${bar.kind === "none" ? "text-faint" : "text-ink"}`}
            >
              {bar.label}
            </span>
            <span
              aria-hidden="true"
              className="relative col-span-2 row-start-2 h-3 rounded-cell bg-white/[0.03] sm:col-span-1 sm:row-start-auto"
            >
              {bar.kind !== "none" && (
                <span
                  data-bar
                  className={`absolute inset-y-0 origin-left rounded-cell ${barColour[bar.kind]}`}
                  style={{
                    left: `${bar.start * 100}%`,
                    width: `max(2px, ${bar.width * 100}%)`,
                  }}
                />
              )}
            </span>
            <span
              data-figure
              className={`text-right text-[0.9375rem] ${bar.kind === "saving" ? "text-mint" : bar.kind === "none" ? "text-faint" : "text-ink"}`}
            >
              {bar.value}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
