"use client";

import { useEffect } from "react";

/**
 * Lets the light inside a `.glass[data-lit]` panel follow a fine pointer. One
 * listener for the whole page, at most one style write per frame, and nothing
 * at all on touch screens.
 */
export function GlassLight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;

    let frame = 0;
    let lit: HTMLElement | null = null;

    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const target = (event.target as Element | null)?.closest<HTMLElement>(
          ".glass[data-lit]",
        );
        if (lit && lit !== target) lit.style.setProperty("--lit", "0");
        lit = target ?? null;
        if (!lit) return;
        const box = lit.getBoundingClientRect();
        lit.style.setProperty("--lx", `${event.clientX - box.left}px`);
        lit.style.setProperty("--ly", `${event.clientY - box.top}px`);
        lit.style.setProperty("--lit", "1");
      });
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      lit?.style.setProperty("--lit", "0");
    };
  }, []);

  return null;
}
