import { InView } from "@/components/ui/in-view";
import { sectionIds } from "@/config/site";
import type { CSSProperties } from "react";

const stages = [
  { name: "Your sentence", owner: "You" },
  { name: "Draft fields", owner: "Language model", ai: true },
  { name: "Corrections", owner: "You" },
  { name: "Prices and tiers", owner: "Published sources" },
  { name: "Arithmetic", owner: "Ordinary code" },
  { name: "Report", owner: "Ordinary code" },
];

const priceRecord = [
  { item: "Input and output price", reason: "The base of every line" },
  { item: "Cache write and read", reason: "Storing a prompt can cost extra" },
  { item: "Batch price", reason: "Used only where one exists" },
  { item: "Official price page", reason: "So you can check us" },
  { item: "Date checked", reason: "So an old price is easy to spot" },
];

const privacy = [
  "We never ask for your provider keys or your prompts.",
  "Nothing is stored until you save a report.",
  "Public links leave out your email and company name.",
];

export function Trust() {
  return (
    <section
      id={sectionIds.trust}
      className="mt-28 border-y border-line bg-surface/70 py-24 shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] md:mt-40 md:py-32"
    >
      <div className="wrap">
        <h2 className="text-headline">
          AI drafts the form. <br className="max-sm:hidden" />
          Code does the maths.
        </h2>

        <InView className="mt-14 md:mt-20">
          <ol className="grid sm:grid-cols-2 lg:grid-cols-6">
            {stages.map(({ name, owner, ai }, index) => (
              <li
                key={name}
                className={`relative border-line-strong px-5 py-6 max-sm:border-l sm:border-t ${
                  ai ? "bg-ink text-ground" : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`settle absolute size-2.5 rounded-cell max-sm:top-8 max-sm:-left-[5.5px] sm:-top-[5.5px] sm:left-5 ${
                    ai ? "bg-ground ring-2 ring-ink" : "bg-mint"
                  }`}
                  style={{ "--step": index * 2 } as CSSProperties}
                />
                <p className="font-display text-xl font-medium">{name}</p>
                <p className={ai ? "mt-1 font-medium" : "mt-1 text-muted"}>
                  {owner}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-8 max-w-[52ch] text-lead text-muted lg:ml-[calc(100%/6)] lg:pl-5">
            A language model touches one step. If it is slow, wrong or switched
            off, you fill in the form and everything after it works the same.
          </p>
        </InView>

        <div className="mt-20 grid gap-x-10 gap-y-14 md:mt-28 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="text-title">Every price carries its paperwork</h3>
            <dl className="mt-6 border-b border-line-strong">
              {priceRecord.map(({ item, reason }) => (
                <div
                  key={item}
                  className="grid gap-x-6 border-t border-line-strong py-3.5 sm:grid-cols-2"
                >
                  <dt className="font-medium">{item}</dt>
                  <dd className="text-muted">{reason}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <h3 className="text-title">What we leave alone</h3>
            <ul className="mt-6 grid gap-5 font-display text-[clamp(1.25rem,1.1rem+0.7vw,1.625rem)] leading-snug">
              {privacy.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
