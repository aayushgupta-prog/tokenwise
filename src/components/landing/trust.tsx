import { InView } from "@/components/ui/in-view";
import { sectionIds } from "@/config/site";
import { MODELS, PRICES_CHECKED_ON, PROVIDERS } from "@/lib/catalogue";
import { formatCalendarDate } from "@/lib/format/date";
import type { CSSProperties } from "react";
import { ProofCount } from "./proof-count";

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
  "We store nothing you enter until you save a report.",
  "Public links leave out your email and company name.",
];

const providers = Object.values(PROVIDERS);

const checkedOn = formatCalendarDate(PRICES_CHECKED_ON);

/** Proof that can be checked: counted from the catalogue, not written by hand. */
const proof = [
  { figure: <ProofCount value={MODELS.length} />, label: "models priced" },
  {
    figure: <ProofCount value={providers.length} />,
    label: "providers, each linked",
  },
  { figure: checkedOn, label: "prices last checked" },
];

export function Trust() {
  return (
    <section
      id={sectionIds.trust}
      className="paper mt-28 py-24 md:mt-44 md:py-36"
    >
      <div className="wrap">
        <h2 className="text-headline">
          AI drafts the form. <br className="max-sm:hidden" />
          Code does the maths.
        </h2>

        <dl className="mt-14 grid border-y border-line-strong sm:grid-cols-3 md:mt-20">
          {proof.map(({ figure, label }) => (
            <div
              key={label}
              className="py-6 max-sm:not-first:border-t max-sm:not-first:border-line sm:px-6 sm:first:pl-0 sm:not-first:border-l sm:not-first:border-line md:py-8"
            >
              <dt className="sr-only">{label}</dt>
              <dd data-figure className="font-display text-metric">
                {figure}
              </dd>
              <dd className="mt-2 text-muted">{label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          Sources:{" "}
          {providers.map((provider, index) => (
            <span key={provider.name}>
              {index > 0 && ", "}
              <a
                href={provider.pricingUrl}
                className="underline decoration-line-strong underline-offset-4 transition-colors duration-150 hover:text-ink hover:decoration-ink"
              >
                {provider.name}
              </a>
            </span>
          ))}
          .
        </p>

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
                    ai ? "bg-ground ring-2 ring-ink" : "bg-accent"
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
