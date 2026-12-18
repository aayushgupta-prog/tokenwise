"use client";

import { useEffect, useRef, useState } from "react";
import { REDUCED_MOTION } from "@/components/motion/anime";
import { loadMotion, whenIdle } from "@/components/motion/scroll";

/*
 * The canvas runs 5rem past the meter's top edge. The ring sits halfway
 * across the gap above the meter: 3.5rem on phones, 5rem from md up.
 */
const ringFromBottom = (narrow: boolean) => (narrow ? 108 : 120);

/** Lanes of the still picture: offsets from the stream's centre line. */
const lanes = [-3, -2, -1, 0, 1, 2, 3];

/**
 * The picture everyone gets first, and keeps without WebGL, without script or
 * with reduced motion: the same stream drawn still, narrowing into the ring.
 */
function StillStream() {
  return (
    <svg
      viewBox="0 0 1600 560"
      className="absolute -bottom-3 left-1/2 h-[560px] md:bottom-0 w-[1600px] max-w-none -translate-x-1/2"
    >
      {lanes.map((lane) => {
        const repeated = lane <= 0;
        const end = repeated ? 330 + lane * 6 : 200 + lane * 34;
        return (
          <path
            key={lane}
            d={`M0 ${200 + lane * 34} C520 ${200 + lane * 34} 560 ${440 + lane * 4} 800 ${440 + lane * 4} S1080 ${end} 1600 ${end}`}
            fill="none"
            stroke={repeated ? "var(--color-accent)" : "var(--color-faint)"}
            strokeOpacity={repeated ? 0.45 : 0.3}
            strokeWidth="1"
          />
        );
      })}
      <ellipse
        cx="800"
        cy="440"
        rx="11"
        ry="34"
        fill="none"
        stroke="var(--color-muted)"
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function canUseWebGl(): boolean {
  const connection = (navigator as { connection?: { saveData?: boolean } })
    .connection;
  if (connection?.saveData) return false;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * The hero's background: a Three.js token stream, loaded after the page has
 * finished loading and the browser is idle, so it never delays the headline.
 * It renders on the GSAP ticker, stops while off screen or in a hidden tab,
 * and is fully disposed on unmount. Purely decorative, hidden from assistive
 * technology.
 */
function yieldToPage() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export function HeroStream() {
  const box = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const container = box.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    if (window.matchMedia(REDUCED_MOTION).matches || !canUseWebGl()) return;

    let disposed = false;
    let teardown: (() => void) | undefined;
    let cancelIdle: (() => void) | undefined;

    const begin = () => {
      cancelIdle = whenIdle(async () => {
        const [{ createTokenStream }, { gsap }] = await Promise.all([
          import("./token-stream-scene"),
          loadMotion(),
        ]);
        // Give the page a turn between evaluating Three.js and building the
        // scene, so neither lands in one long task.
        await yieldToPage();
        if (disposed) return;

        const narrow = window.innerWidth < 768;
        let stream: ReturnType<typeof createTokenStream>;
        try {
          stream = createTokenStream(canvas, {
            ringFromBottom: ringFromBottom(narrow),
            particles: narrow ? 1100 : 2400,
            maxPixelRatio: narrow ? 1.5 : 2,
          });
        } catch {
          return; // No WebGL after all: the still picture stays.
        }

        const resize = () =>
          stream.resize(container.clientWidth, container.clientHeight);
        resize();
        try {
          await stream.prepare();
        } catch {
          stream.dispose();
          return;
        }
        if (disposed) {
          stream.dispose();
          return;
        }
        const resizer = new ResizeObserver(resize);
        resizer.observe(container);

        const tick = (_time: number, deltaMs: number) =>
          stream.render(Math.min(deltaMs, 50) / 1000);
        let onScreen = true;
        let running = false;
        const update = () => {
          const next = onScreen && !document.hidden;
          if (next === running) return;
          running = next;
          if (running) gsap.ticker.add(tick);
          else gsap.ticker.remove(tick);
        };
        const watcher = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          update();
        });
        watcher.observe(container);
        document.addEventListener("visibilitychange", update);

        // GSAP owns the scroll value; the scene only reads it.
        const state = { progress: 0 };
        const scrub = gsap.to(state, {
          progress: 1,
          ease: "none",
          onUpdate: () => stream.setProgress(state.progress),
          scrollTrigger: {
            trigger: container,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });

        const onContextLost = (event: Event) => {
          event.preventDefault();
          onScreen = false;
          update();
          setLive(false);
        };
        canvas.addEventListener("webglcontextlost", onContextLost);

        stream.render(0);
        update();
        setLive(true);

        teardown = () => {
          canvas.removeEventListener("webglcontextlost", onContextLost);
          document.removeEventListener("visibilitychange", update);
          watcher.disconnect();
          resizer.disconnect();
          gsap.ticker.remove(tick);
          scrub.scrollTrigger?.kill();
          scrub.kill();
          stream.dispose();
        };
      });
    };

    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      disposed = true;
      window.removeEventListener("load", begin);
      cancelIdle?.();
      teardown?.();
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden="true"
      data-live={live || undefined}
      className="hero-stream pointer-events-none absolute inset-x-0 top-0 -bottom-[8.5rem] overflow-hidden md:-bottom-[10rem]"
    >
      <StillStream />
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
