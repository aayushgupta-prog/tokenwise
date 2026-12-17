"use client";

import { cubicBezier } from "animejs/easings/cubic-bezier";
import { createScope, type Scope } from "animejs/scope";
import { useEffect, type DependencyList, type RefObject } from "react";

/*
 * Anime.js is imported module by module, so a page only downloads the parts
 * it uses. The curves match --ease-out and --ease-in-out in globals.css.
 */
export const easeOut = cubicBezier(0.23, 1, 0.32, 1);
export const easeInOut = cubicBezier(0.77, 0, 0.175, 1);

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION).matches;
}

/**
 * Runs animations inside one Anime.js scope rooted at `root`. Every animation
 * and timeline made in `setup` is reverted when the component unmounts or the
 * dependencies change, so nothing keeps running or holds stale inline styles.
 * `setup` receives whether the visitor asked for reduced motion.
 */
export function useAnimeScope(
  root: RefObject<HTMLElement | null>,
  setup: (reduced: boolean, scope: Scope) => void | (() => void),
  deps: DependencyList,
): void {
  useEffect(() => {
    if (!root.current) return;
    const scope = createScope({
      root: root.current,
      mediaQueries: { reduced: REDUCED_MOTION },
    }).add((self) => setup(Boolean(self?.matches.reduced), self!));
    return () => scope.revert();
    // The caller owns the dependency list, as with useEffect itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
