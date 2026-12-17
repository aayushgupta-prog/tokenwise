"use client";

import { animate } from "animejs/animation";
import { useRef } from "react";
import { easeOut } from "@/components/motion/anime";
import { useScrollScene } from "@/components/motion/scroll";

/**
 * A whole number from the catalogue, counted up once when it first scrolls
 * into view. The real figure is in the HTML from the start, so it reads the
 * same without script, under reduced motion and to screen readers. GSAP
 * reports when it is in view; Anime.js counts the digits.
 */
export function ProofCount({ value }: { value: number }) {
  const figure = useRef<HTMLSpanElement>(null);

  useScrollScene(
    figure,
    ({ ScrollTrigger }, node) => {
      if (node.getBoundingClientRect().top < window.innerHeight) return;
      const counter = { value: 0 };
      let count: ReturnType<typeof animate> | undefined;
      node.textContent = "0";
      ScrollTrigger.create({
        trigger: node,
        start: "top 88%",
        once: true,
        onEnter: () => {
          count = animate(counter, {
            value,
            duration: 900,
            ease: easeOut,
            modifier: Math.round,
            onUpdate: () => {
              node.textContent = String(counter.value);
            },
          });
        },
      });
      return () => {
        count?.cancel();
        node.textContent = String(value);
      };
    },
    [value],
  );

  return <span ref={figure}>{value}</span>;
}
