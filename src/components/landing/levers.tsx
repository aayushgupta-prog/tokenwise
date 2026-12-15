import type { ComponentType } from "react";
import { InView } from "@/components/ui/in-view";
import { sectionIds, site } from "@/config/site";
import {
  BatchVisual,
  CachingVisual,
  CheaperModelVisual,
  RoutingVisual,
} from "./lever-visuals";

const levers: {
  name: string;
  action: string;
  skipped: string;
  Visual: ComponentType;
  wide?: boolean;
}[] = [
  {
    name: "A cheaper model",
    action: "The lowest price that still clears your quality bar for the task.",
    skipped: "Skipped when nothing cheaper clears it.",
    Visual: CheaperModelVisual,
    wide: true,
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
    wide: true,
  },
];

export function Levers() {
  return (
    <section id={sectionIds.levers} className="pt-28 md:pt-44">
      <div className="wrap">
        <h2 className="max-w-[16ch] text-headline">
          Four ways to pay less, counted once
        </h2>
        <p className="mt-6 max-w-[58ch] text-lead text-muted">
          Savings overlap. Caching on a model you are about to replace saves
          nothing, so each step starts from the bill the one before it left.
        </p>

        <ol className="mt-14 grid border-t border-line-strong lg:grid-cols-12">
          {levers.map(({ name, action, skipped, Visual, wide }, index) => (
            <li
              key={name}
              className={`border-b border-line-strong lg:odd:border-r ${wide ? "lg:col-span-7" : "lg:col-span-5"}`}
            >
              <InView
                className={`flex h-full flex-col gap-8 py-9 md:py-12 ${index % 2 === 0 ? "lg:pr-10" : "lg:pl-10"} ${wide ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] xl:gap-10" : ""}`}
              >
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
                <div className={`mt-auto ${wide ? "xl:my-auto" : ""}`}>
                  <Visual />
                </div>
              </InView>
            </li>
          ))}
        </ol>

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
