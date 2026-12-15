"use client";

import { useState, type CSSProperties } from "react";
import { InView } from "@/components/ui/in-view";
import { sectionIds } from "@/config/site";

/** Parts of the example sentence that a field can come from. */
const sentence = [
  { text: "We run a " },
  { text: "support bot", id: "bot" },
  { text: " on " },
  { text: "GPT-4-class models", id: "model", unbroken: true },
  { text: ", " },
  { text: "about 40k chats a month", id: "chats" },
  { text: " with a " },
  { text: "long system prompt", id: "prompt" },
  { text: ". A " },
  { text: "nightly job", id: "nightly" },
  { text: " " },
  { text: "tags 200k tickets", id: "tickets" },
  { text: "." },
] as const;

type PhraseId = Extract<(typeof sentence)[number], { id: string }>["id"];
type Origin = "stated" | "guess" | "missing";

interface ExampleField {
  label: string;
  value: string;
  origin: Origin;
  from?: PhraseId;
}

const originStyles: Record<Origin, { label: string; className: string }> = {
  stated: { label: "You said", className: "border-transparent text-faint" },
  guess: {
    label: "Our guess",
    className: "border-dashed border-faint text-ink",
  },
  missing: {
    label: "You choose",
    className: "border-ink bg-ink text-ground",
  },
};

const lines: { name: string; fields: ExampleField[] }[] = [
  {
    name: "Support bot",
    fields: [
      {
        label: "Model",
        value: "GPT-4 class",
        origin: "missing",
        from: "model",
      },
      { label: "Task", value: "Chat", origin: "stated", from: "bot" },
      {
        label: "Requests",
        value: "40,000 a month",
        origin: "stated",
        from: "chats",
      },
      {
        label: "Repeated input",
        value: "75%",
        origin: "guess",
        from: "prompt",
      },
      { label: "Input", value: "2,400 tokens", origin: "guess" },
    ],
  },
  {
    name: "Ticket tagging",
    fields: [
      { label: "Model", value: "Not mentioned", origin: "missing" },
      {
        label: "Task",
        value: "Classification",
        origin: "stated",
        from: "tickets",
      },
      {
        label: "Requests",
        value: "200,000 × 30 nights",
        origin: "guess",
        from: "nightly",
      },
      {
        label: "Can wait a day",
        value: "100%",
        origin: "guess",
        from: "nightly",
      },
      { label: "Input", value: "800 tokens", origin: "guess" },
    ],
  },
];

export function IntakeExample() {
  const [traced, setTraced] = useState<PhraseId | null>(null);

  return (
    <section id={sectionIds.intake} className="pt-24 md:pt-36">
      <div className="wrap">
        <div className="grid gap-x-10 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h2 className="text-headline lg:col-span-8">
            You write a sentence. <br className="max-sm:hidden" />
            We show our guesses.
          </h2>
          <p className="max-w-[46ch] text-lead text-muted lg:col-span-4">
            Nothing is priced until you have checked the fields. Change any of
            them, or skip the sentence and fill in the form yourself.
          </p>
        </div>

        <InView className="mt-14 md:mt-20">
          <figure>
            <blockquote className="max-w-[34ch] font-display text-[clamp(1.5rem,1rem+2.1vw,2.75rem)] leading-[1.32] tracking-tight text-faint lg:ml-[calc(100%/12)]">
              <span aria-hidden="true">“</span>
              {sentence.map((part, index) =>
                "id" in part ? (
                  <mark
                    key={index}
                    data-traced={traced === part.id}
                    data-unbroken={"unbroken" in part}
                    className="trace bg-transparent text-ink data-[traced=true]:text-mint-bright data-[unbroken=true]:whitespace-nowrap"
                    style={{ "--step": index } as CSSProperties}
                  >
                    {part.text}
                  </mark>
                ) : (
                  <span key={index}>{part.text}</span>
                ),
              )}
              <span aria-hidden="true">”</span>
            </blockquote>

            <div className="mt-12 grid border-y border-line-strong md:mt-16 lg:grid-cols-2">
              {lines.map((line) => (
                <div
                  key={line.name}
                  className="py-8 max-lg:not-first:border-t max-lg:not-first:border-line-strong lg:py-10 lg:first:pr-12 lg:not-first:border-l lg:not-first:border-line-strong lg:not-first:pl-12"
                >
                  <h3 className="text-title">{line.name}</h3>
                  <dl className="mt-5">
                    {line.fields.map((field) => (
                      <div
                        key={field.label}
                        onPointerEnter={() => setTraced(field.from ?? null)}
                        onPointerLeave={() => setTraced(null)}
                        className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-t border-line py-3 transition-colors duration-150 hover:border-line-strong sm:grid-cols-[9.5rem_1fr_auto]"
                      >
                        <dt className="text-sm text-muted max-sm:col-span-2 sm:text-base">
                          {field.label}
                        </dt>
                        <dd className="font-medium">{field.value}</dd>
                        <dd
                          className={`rounded-[4px] border px-2 py-0.5 text-sm font-medium whitespace-nowrap ${originStyles[field.origin].className}`}
                        >
                          {originStyles[field.origin].label}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </figure>
        </InView>
      </div>
    </section>
  );
}
