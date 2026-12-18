"use client";

import type { gsap as Gsap } from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { useEffect, type DependencyList, type RefObject } from "react";
import { REDUCED_MOTION } from "./anime";

/*
 * Who owns what, so two libraries never move the same property:
 *   CSS        the hero entrance, hover, press and focus
 *   Anime.js   figures, bars and highlights inside a component
 *   GSAP       anything tied to the scroll position (ScrollTrigger)
 *   Lenis      wheel smoothing, driven by the GSAP ticker; touch stays native
 *   Three.js   the hero canvas, rendered on the same GSAP ticker
 * There is one animation frame loop: gsap.ticker.
 */

export interface Motion {
  gsap: typeof Gsap;
  ScrollTrigger: typeof ScrollTriggerType;
}

let motion: Promise<Motion> | null = null;
let loaded: Motion | null = null;

/** GSAP and ScrollTrigger, downloaded once, after the page is interactive. */
export function loadMotion(): Promise<Motion> {
  motion ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
    ([{ gsap }, { ScrollTrigger }]) => {
      // GSAP only loads when motion is allowed, and then Lenis does the
      // smoothing. ScrollTrigger remembers a smooth scroll-behavior it sees
      // and writes it back inline after every refresh, which would smooth
      // every Lenis frame a second time, so switch the CSS one off first.
      document.documentElement.style.scrollBehavior = "auto";
      gsap.registerPlugin(ScrollTrigger);
      loaded = { gsap, ScrollTrigger };
      return loaded;
    },
  );
  return motion;
}

/** GSAP if something has already asked for it, without downloading it. */
export function loadedMotion(): Motion | null {
  return loaded;
}

let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null): void {
  lenis = instance;
}

/**
 * Brings `target` into view and moves focus to it. With smooth scrolling on,
 * the page glides there; otherwise it jumps, as the browser would.
 */
export function scrollToAndFocus(target: HTMLElement): void {
  if (!target.hasAttribute("tabindex") && target.tabIndex < 0) {
    target.setAttribute("tabindex", "-1");
  }
  if (lenis && !window.matchMedia(REDUCED_MOTION).matches) {
    target.focus({ preventScroll: true });
    // Lenis honours the page's scroll-padding-top, as a native jump does,
    // so the sticky header never covers the target.
    lenis.scrollTo(target);
    return;
  }
  target.focus();
}

/** Waits until the browser is idle, so nothing here competes with first paint. */
export function whenIdle(run: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(run, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 600);
  return () => clearTimeout(id);
}

/**
 * Builds scroll-linked animations for one component once GSAP has loaded.
 * Everything made in `setup` lives in a gsap.context rooted at `root`, so it
 * is reverted (inline styles and ScrollTriggers alike) on unmount. With
 * reduced motion nothing loads and the content keeps its resting state.
 */
export function useScrollScene(
  root: RefObject<HTMLElement | null>,
  setup: (motion: Motion, root: HTMLElement) => void | (() => void),
  deps: DependencyList,
): void {
  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION).matches) return;
    let cancelled = false;
    let teardown: (() => void) | void;
    let context: ReturnType<Motion["gsap"]["context"]> | undefined;

    const cancelIdle = whenIdle(() => {
      void loadMotion().then((motion) => {
        const element = root.current;
        if (cancelled || !element) return;
        context = motion.gsap.context(() => {
          teardown = setup(motion, element);
        }, element);
      });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      teardown?.();
      context?.revert();
    };
    // The caller owns the dependency list, as with useEffect itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
