"use client";

import { Menu } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { navLinks, primaryAction } from "@/config/site";
import { Logo } from "./logo";

const MENU_ID = "site-menu";

/** The section crossing the upper middle of the screen, if any. */
function useCurrentSection(): string | null {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) visible.add(target.id);
          else visible.delete(target.id);
        }
        setCurrent(navLinks.find(({ id }) => visible.has(id))?.id ?? null);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const { id } of navLinks) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return current;
}

/**
 * One mint bar under the main navigation that slides to the current section,
 * so the eye follows the change instead of seeing one bar vanish and another
 * appear.
 */
function useIndicator(current: string | null) {
  const list = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = bar.current;
    const link = current
      ? list.current?.querySelector<HTMLElement>(`[href="/#${current}"]`)
      : null;
    if (!element) return;
    if (!link) {
      element.style.opacity = "0";
      return;
    }
    const inset = 16;
    element.style.opacity = "1";
    element.style.transform = `translateX(${link.offsetLeft + inset}px) scaleX(${(link.offsetWidth - inset * 2) / 100})`;
  }, [current]);

  return { list, bar };
}

export function SiteHeader() {
  const current = useCurrentSection();
  const menu = useRef<HTMLDivElement>(null);
  const { list, bar } = useIndicator(current);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ground/72 shadow-[inset_0_-1px_0_rgb(255_255_255/0.02)] backdrop-blur-xl backdrop-saturate-150">
      <div className="wrap flex h-17 items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul ref={list} className="relative flex">
            {navLinks.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`/#${id}`}
                  aria-current={current === id ? "location" : undefined}
                  className="relative inline-flex h-17 items-center px-4 text-[0.9375rem] font-medium text-muted transition-colors duration-150 hover:text-ink aria-[current]:text-ink"
                >
                  {label}
                </a>
              </li>
            ))}
            <span
              ref={bar}
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px left-0 h-0.5 w-[100px] origin-left rounded-full bg-mint opacity-0 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none"
            />
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink
            href={primaryAction.href}
            size="compact"
            tone="quiet"
            className="max-sm:hidden"
          >
            {primaryAction.label}
          </ButtonLink>
          <button
            type="button"
            popoverTarget={MENU_ID}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong bg-raised/60 px-3.5 font-medium transition-transform duration-150 active:scale-[0.97] lg:hidden"
          >
            <Menu aria-hidden="true" className="size-4.5" />
            Menu
          </button>
        </div>
      </div>

      <div
        ref={menu}
        id={MENU_ID}
        popover="auto"
        className="site-menu fixed inset-x-0 top-17 bottom-auto m-0 w-full border-b border-white/[0.08] bg-surface/90 text-ink backdrop-blur-xl lg:hidden"
      >
        <nav aria-label="Menu" className="wrap py-3">
          <ul>
            {navLinks.map(({ id, label }, index) => (
              <li
                key={id}
                className="menu-item border-b border-line last:border-0"
                style={{ "--i": index } as React.CSSProperties}
              >
                <a
                  href={`/#${id}`}
                  onClick={() => menu.current?.hidePopover()}
                  className="flex min-h-14 items-center font-display text-xl"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <ButtonLink
            href={primaryAction.href}
            onClick={() => menu.current?.hidePopover()}
            className="menu-item mt-4 mb-2 w-full sm:hidden"
            style={{ "--i": navLinks.length } as React.CSSProperties}
          >
            {primaryAction.label}
          </ButtonLink>
        </nav>
      </div>
    </header>
  );
}
