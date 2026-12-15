"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface InViewProps {
  children: ReactNode;
  className?: string;
}

/**
 * Plays the reveals inside it once, when it scrolls into view. Without script,
 * or when the block is already on screen, nothing is ever hidden.
 */
export function InView({ children, className }: InViewProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.inview = "pending";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.dataset.inview = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.dataset.inview = "shown";
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
