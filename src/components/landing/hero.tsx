import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction, sectionIds, site } from "@/config/site";

export function Hero() {
  return (
    <section className="wrap relative pt-8 md:pt-12">
      <p data-enter className="annotation">
        Free, no sign-up. For teams paying for LLM APIs
      </p>
      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-12 lg:items-end">
        <h1 className="text-display lg:col-span-8">
          <span className="rise-line">
            <span>See what your LLM bill</span>
          </span>
          <span className="rise-line">
            <span>should be</span>
          </span>
        </h1>
        <div
          data-enter
          style={{ "--enter": 3 } as CSSProperties}
          className="lg:col-span-4 lg:pb-2"
        >
          <p className="max-w-[44ch] text-lead text-muted">
            {site.description}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href={primaryAction.href}>
              {primaryAction.label}
            </ButtonLink>
            <ButtonLink href={`#${sectionIds.intake}`} tone="quiet">
              See how it works
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
