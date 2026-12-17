"use client";

import { animate } from "animejs/animation";
import { stagger } from "animejs/utils";
import type { FunctionValue } from "animejs";
import { useRef } from "react";
import { easeOut, useAnimeScope } from "@/components/motion/anime";

/** How strongly each repeat shows, fading with distance from the original. */
const ECHO_OPACITY = [0.34, 0.27, 0.2, 0.14, 0.09, 0.05];
const echoOpacity: FunctionValue<number> = (_target, index = 0) =>
  ECHO_OPACITY[index];

/**
 * The same prompt line again and again, fading out. When it first scrolls
 * into view the copies slide out from under the original one after another,
 * the way a prompt is sent again. The copies are a pattern, not text to read,
 * so they are drawn as generated content.
 */
export function PromptEcho({ prompt }: { prompt: string }) {
  const root = useRef<HTMLDivElement>(null);

  useAnimeScope(
    root,
    (reduced) => {
      const element = root.current;
      if (reduced || !element) return;
      if (element.getBoundingClientRect().top < window.innerHeight) return;

      const copies = element.querySelectorAll<HTMLElement>("[data-copy]");
      copies.forEach((copy) => (copy.style.opacity = "0"));
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          animate(copies, {
            opacity: { from: 0, to: echoOpacity },
            y: ["-60%", "0%"],
            duration: 900,
            delay: stagger(110),
            ease: easeOut,
          });
        },
        { rootMargin: "0px 0px -20% 0px" },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [],
  );

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="font-display text-[clamp(1.5rem,0.9rem+2.6vw,3.25rem)] leading-[1.22] tracking-tight whitespace-nowrap select-none"
    >
      <div className="relative z-10 text-accent-ink">{prompt}</div>
      {ECHO_OPACITY.map((opacity) => (
        <div
          key={opacity}
          data-copy={prompt}
          className="text-muted before:content-[attr(data-copy)]"
          style={{ opacity }}
        />
      ))}
    </div>
  );
}
