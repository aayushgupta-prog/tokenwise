"use client";

import { useId, type CSSProperties } from "react";

interface StopSliderProps {
  label: string;
  stops: readonly number[];
  value: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}

/**
 * A range input that moves through fixed stops, so one control can span
 * hundreds to millions without fiddly precision.
 */
export function StopSlider({
  label,
  stops,
  value,
  format,
  onChange,
}: StopSliderProps) {
  const id = useId();
  const index = Math.max(0, stops.indexOf(value));
  const fill = `${(index / (stops.length - 1)) * 100}%`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-muted">
          {label}
        </label>
        <output
          htmlFor={id}
          className="font-display text-xl font-medium tabular-nums"
          aria-hidden="true"
        >
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={0}
        max={stops.length - 1}
        step={1}
        value={index}
        aria-valuetext={format(value)}
        style={{ "--fill": fill } as CSSProperties}
        onChange={(event) => onChange(stops[Number(event.target.value)])}
      />
    </div>
  );
}
