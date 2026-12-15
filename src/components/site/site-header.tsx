"use client";

import { Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

export function SiteHeader() {
  const current = useCurrentSection();
  const menu = useRef<HTMLDivElement>(null);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground/92 backdrop-blur-md">
      <div className="wrap flex h-17 items-center justify-between gap-6">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex">
            {navLinks.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`/#${id}`}
                  aria-current={current === id ? "location" : undefined}
                  className="group relative inline-flex h-17 items-center px-4 text-[0.9375rem] font-medium text-muted transition-colors duration-150 hover:text-ink aria-[current]:text-ink"
                >
                  {label}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-4 -bottom-px h-0.5 origin-left scale-x-0 bg-mint transition-transform duration-300 ease-out group-aria-[current]:scale-x-100"
                  />
                </a>
              </li>
            ))}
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
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong px-3.5 font-medium lg:hidden"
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
        className="site-menu fixed inset-x-0 top-17 bottom-auto m-0 w-full border-b border-line-strong bg-surface text-ink lg:hidden"
      >
        <nav aria-label="Menu" className="wrap py-3">
          <ul>
            {navLinks.map(({ id, label }) => (
              <li key={id} className="border-b border-line last:border-0">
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
        </nav>
      </div>
    </header>
  );
}
