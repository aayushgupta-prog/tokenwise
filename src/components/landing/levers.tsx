import { sectionIds } from "@/config/site";
import { LeverGlyph, type LeverId } from "./lever-glyph";

const levers: {
  id: LeverId;
  name: string;
  action: string;
  skipped: string;
}[] = [
  {
    id: "downgrade",
    name: "A cheaper model",
    action:
      "Finds the cheapest model whose quality tier meets your bar for that task.",
    skipped: "Skipped when nothing cheaper clears the bar.",
  },
  {
    id: "routing",
    name: "Routing",
    action:
      "Sends easy requests to a small model and keeps the rest where they are.",
    skipped: "Skipped when the whole line has already moved.",
  },
  {
    id: "caching",
    name: "Prompt caching",
    action:
      "Prices your repeated input at the cache rate of the model you end up on.",
    skipped: "Skipped when no input repeats.",
  },
  {
    id: "batch",
    name: "Batch pricing",
    action: "Applies the provider’s batch price to requests that can wait.",
    skipped: "Skipped when people are waiting for the answer.",
  },
  {
    id: "committed",
    name: "Committed capacity",
    action: "Adds Meterline’s discount, an assumed flat 20% off list price.",
    skipped: "Shown on its own, never mixed into your headline savings.",
  },
];

export function Levers() {
  return (
    <section
      id={sectionIds.levers}
      className="section-space scroll-mt-4 bg-mist"
    >
      <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]">
        <div className="lg:sticky lg:top-12 lg:self-start">
          <h2 className="max-w-[14ch] text-title">
            Five savings, counted once
          </h2>
          <p className="mt-5 max-w-[42ch] text-lead text-muted">
            Savings overlap. Caching on a model you are about to replace is not
            a saving, so each step starts from the bill the last one left.
          </p>
        </div>
        <ol>
          {levers.map((lever, index) => (
            <li
              key={lever.id}
              className="grid gap-x-8 gap-y-4 border-t border-line py-7 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[90px_1fr]"
            >
              <div className="pt-1.5">
                <LeverGlyph lever={lever.id} />
              </div>
              <div>
                <h3 className="text-xl font-bold">
                  {index + 1}. {lever.name}
                </h3>
                <p className="mt-1.5 max-w-[54ch] text-lg">{lever.action}</p>
                <p className="mt-1 max-w-[54ch] text-muted">{lever.skipped}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
