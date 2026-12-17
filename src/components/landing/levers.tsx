"use client";

import { useRef, useState, type ComponentType } from "react";
import { CountUp } from "@/components/motion/count-up";
import { useScrollScene } from "@/components/motion/scroll";
import { InView } from "@/components/ui/in-view";
import { sectionIds, site } from "@/config/site";
import { formatFull } from "@/lib/format/number";
import {
  BatchVisual,
  CachingVisual,
  CheaperModelVisual,
  RoutingVisual,
} from "./lever-visuals";
import { exampleLines, summarise } from "./report-example";

const levers: {
  name: string;
  action: string;
  skipped: string;
  Visual: ComponentType;
}[] = [
  {
    name: "A cheaper model",
    action: "The lowest price that still clears your quality bar for the task.",
    skipped: "Skipped when nothing cheaper clears it.",
    Visual: CheaperModelVisual,
  },
  {
    name: "Routing",
    action: "Easy requests go to a small model. Hard ones stay where they are.",
    skipped: "Skipped when the whole line has already moved.",
    Visual: RoutingVisual,
  },
  {
    name: "Prompt caching",
    action:
      "Repeated input, priced at the cache rate of the model you end up on.",
    skipped: "Skipped when no input repeats.",
    Visual: CachingVisual,
  },
  {
    name: "Batch pricing",
    action: "The provider’s batch price for requests that can wait a day.",
    skipped: "Skipped when someone is waiting for the answer.",
    Visual: BatchVisual,
  },
];

/*
 * The running bill uses the same made-up example as the report preview, so
 * the two sections agree. steps[0] is today; the next four are the levers.
 */
const example = summarise(exampleLines);
const leverSteps = example.steps.slice(1, 1 + levers.length);
/** The bill left after 0, 1, 2, 3 or 4 levers. */
const remaining = [example.current, ...leverSteps.map((step) => step.start)];
const allApplied = levers.length;
const dollars = (amount: number) => `$${formatFull(amount)}`;

function RunningBill({ applied }: { applied: number }) {
  const left = remaining[applied];
  return (
    <div className="sheet p-6 md:p-7">
      <p className="annotation">The example report, lever by lever</p>
      <p className="mt-3 flex items-baseline gap-2 font-display text-metric text-ink">
        <CountUp
          value={left}
          from={example.optimised}
          format={dollars}
          durationMs={600}
        />
        <span className="font-sans text-lg text-muted">a month</span>
      </p>
      <div
        aria-hidden="true"
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
      >
        <div
          className="h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-(--ease-out)"
          style={{ transform: `scaleX(${left / example.current})` }}
        />
      </div>
      <p className="mt-2.5 text-sm text-faint">
        From {dollars(example.current)} today
      </p>
      <ol className="mt-6 grid border-t border-line pt-3 text-[0.9375rem]">
        {leverSteps.map((step, index) => {
          const done = index < applied;
          return (
            <li
              key={step.label}
              className={`flex items-center justify-between gap-4 py-2 transition-colors duration-300 ${done ? "text-ink" : "text-faint"}`}
            >
              <span className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`h-3.5 w-0.5 rounded-full transition-colors duration-300 ${index === applied - 1 ? "bg-accent-ink" : "bg-transparent"}`}
                />
                {step.label}
              </span>
              <span className="tabular-nums">−{dollars(step.amount)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Levers() {
  const section = useRef<HTMLElement>(null);
  // Every lever applied: what the page shows without script or motion.
  const [applied, setApplied] = useState(allApplied);

  // On wide screens the bill stays beside the levers and drops as each one
  // reaches the middle of the screen. GSAP only reports the positions.
  useScrollScene(
    section,
    ({ gsap, ScrollTrigger }, root) => {
      const media = gsap.matchMedia();
      media.add("(min-width: 1024px)", () => {
        const items = root.querySelectorAll<HTMLElement>("[data-lever]");
        setApplied(0);
        items.forEach((item, index) => {
          ScrollTrigger.create({
            trigger: item,
            start: "top 62%",
            onEnter: () => setApplied(index + 1),
            onLeaveBack: () => setApplied(index),
          });
        });
        return () => setApplied(allApplied);
      });
      return () => media.revert();
    },
    [],
  );

  return (
    <section ref={section} id={sectionIds.levers} className="pt-28 md:pt-44">
      <div className="wrap">
        <h2 className="max-w-[16ch] text-headline">
          Four ways to pay less, counted once
        </h2>
        <p className="mt-6 max-w-[58ch] text-lead text-muted">
          Savings overlap. Caching on a model you are about to replace saves
          nothing, so each step starts from the bill the one before it left.
        </p>

        <div className="mt-14 grid gap-x-16 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <RunningBill applied={applied} />
            </div>
          </div>

          <ol className="border-t border-line lg:col-span-7">
            {levers.map(({ name, action, skipped, Visual }, index) => (
              <li key={name} data-lever className="border-b border-line">
                <InView className="flex flex-col gap-8 py-10 md:py-14">
                  <div>
                    <h3 className="text-title">
                      <span className="text-faint tabular-nums">
                        {index + 1}.
                      </span>{" "}
                      {name}
                    </h3>
                    <p className="mt-2 max-w-[46ch] text-lg">{action}</p>
                    <p className="mt-1 text-muted">{skipped}</p>
                  </div>
                  <Visual />
                </InView>
              </li>
            ))}
          </ol>
        </div>

        <p className="grid gap-x-10 gap-y-2 py-8 lg:grid-cols-12">
          <span className="font-display text-xl font-medium lg:col-span-4">
            Then, if you want it: {site.company}
          </span>
          <span className="max-w-[64ch] text-muted lg:col-span-8">
            Committed capacity takes an assumed flat 20% off list price. It
            needs a contract, so it is shown on its own and never added to your
            headline savings.
          </span>
        </p>
      </div>
    </section>
  );
}
