"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { REDUCED_MOTION } from "./anime";
import {
  loadedMotion,
  loadMotion,
  scrollToAndFocus,
  setLenis,
  whenIdle,
} from "./scroll";

/** A click on a link to a place on this page, made without modifier keys. */
function samePageTarget(event: MouseEvent): HTMLElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.("a[href*='#']");
  if (!(link instanceof HTMLAnchorElement)) return null;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname) {
    return null;
  }
  const id = decodeURIComponent(url.hash.slice(1));
  return id ? document.getElementById(id) : null;
}

/**
 * Smooth wheel scrolling with Lenis, driven by the GSAP ticker so the page
 * has a single animation frame loop. Touch scrolling stays native. Nothing
 * loads for visitors who ask for reduced motion, and it switches off at once
 * if they ask while the page is open.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    let stop: (() => void) | null = null;
    let cancelled = false;

    const start = () => {
      const cancelIdle = whenIdle(async () => {
        const [{ gsap, ScrollTrigger }, { default: Lenis }] = await Promise.all(
          [loadMotion(), import("lenis")],
        );
        if (cancelled || query.matches) return;

        const lenis = new Lenis({
          autoRaf: false,
          allowNestedScroll: true,
          stopInertiaOnNavigate: true,
        });
        const tick = (time: number) => lenis.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        setLenis(lenis);

        const onClick = (event: MouseEvent) => {
          const target = samePageTarget(event);
          if (!target) return;
          event.preventDefault();
          history.pushState(null, "", `#${target.id}`);
          scrollToAndFocus(target);
        };
        // Capture phase, so this runs before next/link starts a second scroll.
        window.addEventListener("click", onClick, { capture: true });
        void document.fonts.ready.then(() => ScrollTrigger.refresh());

        stop = () => {
          window.removeEventListener("click", onClick, { capture: true });
          gsap.ticker.remove(tick);
          setLenis(null);
          lenis.destroy();
        };
      });
      stop = cancelIdle;
    };

    const onPreferenceChange = () => {
      stop?.();
      stop = null;
      if (!query.matches) start();
    };

    if (!query.matches) start();
    query.addEventListener("change", onPreferenceChange);
    return () => {
      cancelled = true;
      query.removeEventListener("change", onPreferenceChange);
      stop?.();
    };
  }, []);

  // New page, new heights: re-measure every scroll-linked animation.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      loadedMotion()?.ScrollTrigger.refresh(),
    );
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
