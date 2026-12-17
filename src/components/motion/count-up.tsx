"use client";

import { animate } from "animejs/animation";
import { useLayoutEffect, useRef } from "react";
import { easeOut, prefersReducedMotion } from "./anime";

interface CountUpProps {
  value: number;
  format: (value: number) => string;
  /** Where the count starts on first show. Later changes count from the old value. */
  from?: number;
  durationMs?: number;
  className?: string;
}

/**
 * A figure that counts to its value. Screen readers get the exact final
 * figure at once; only the visible digits move. Client-rendered only.
 */
export function CountUp({
  value,
  format,
  from = 0,
  durationMs = 900,
  className,
}: CountUpProps) {
  const shown = useRef<HTMLSpanElement>(null);
  const last = useRef(from);

  useLayoutEffect(() => {
    const node = shown.current;
    if (!node) return;
    const start = last.current;
    last.current = value;
    if (prefersReducedMotion() || start === value) {
      node.textContent = format(value);
      return;
    }
    const counter = { value: start };
    const animation = animate(counter, {
      value,
      duration: durationMs,
      ease: easeOut,
      onUpdate: () => {
        node.textContent = format(counter.value);
      },
      onComplete: () => {
        node.textContent = format(value);
      },
    });
    return () => {
      animation.cancel();
      node.textContent = format(value);
    };
  }, [value, format, durationMs]);

  return (
    <span className={className} data-figure>
      <span className="sr-only">{format(value)}</span>
      {/* Written only by the effect, so React never fights the animation. */}
      <span ref={shown} aria-hidden="true" />
    </span>
  );
}
