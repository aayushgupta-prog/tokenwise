import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction, sectionIds, site } from "@/config/site";
import { HeroStream } from "./hero-stream";

export function Hero() {
  return (
    <section className="relative isolate">
      <HeroStream />
      <div className="wrap relative pt-16 text-center md:pt-28">
        <p data-enter className="annotation">
          Free, no sign-up. For teams paying for LLM APIs
        </p>
        <div className="mt-5 flex flex-col items-center gap-7">
          <h1 className="text-display">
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
            className="flex flex-col items-center"
          >
            <p className="max-w-[46ch] text-lead text-muted">
              {site.description}
            </p>
            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
              <ButtonLink href={primaryAction.href}>
                {primaryAction.label}
              </ButtonLink>
              <ButtonLink href={`#${sectionIds.intake}`} tone="quiet">
                See how it works
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
