import { sectionIds } from "@/config/site";

type Origin = "stated" | "assumed" | "missing";

interface ExampleField {
  label: string;
  value: string;
  origin: Origin;
}

const originStyles: Record<Origin, { label: string; className: string }> = {
  stated: { label: "You said", className: "text-muted" },
  assumed: { label: "We assumed", className: "bg-mist text-ink" },
  missing: { label: "You choose", className: "bg-ink text-on-petrol" },
};

const lines: { name: string; fields: ExampleField[] }[] = [
  {
    name: "Support bot",
    fields: [
      { label: "Model", value: "GPT-4 class", origin: "missing" },
      { label: "Task", value: "Chat", origin: "stated" },
      { label: "Requests", value: "40,000 a month", origin: "stated" },
      { label: "Input", value: "2,400 tokens", origin: "assumed" },
      { label: "Repeated input", value: "75%", origin: "assumed" },
    ],
  },
  {
    name: "Ticket tagging",
    fields: [
      { label: "Model", value: "Not mentioned", origin: "missing" },
      { label: "Task", value: "Classification", origin: "stated" },
      { label: "Requests", value: "200,000 × 30 nights", origin: "assumed" },
      { label: "Input", value: "800 tokens", origin: "assumed" },
      { label: "Can wait 24 hours", value: "100%", origin: "assumed" },
    ],
  },
];

export function IntakeExample() {
  return (
    <section id={sectionIds.intake} className="section-space scroll-mt-4">
      <div className="wrap">
        <h2 className="max-w-[22ch] text-title">
          Describe your workload in plain English
        </h2>
        <p className="mt-5 max-w-[60ch] text-lead text-muted">
          You check every field before anything is priced. Guesses are marked as
          guesses, and you can fill in the form yourself instead.
        </p>

        <figure className="mt-12 grid overflow-hidden rounded-panel border border-line lg:grid-cols-[1fr_1.7fr]">
          <blockquote className="bg-mist p-6 text-xl leading-relaxed font-medium sm:p-9 sm:text-2xl sm:leading-relaxed lg:text-[1.75rem]">
            “We run a support bot on{" "}
            <span className="whitespace-nowrap">GPT-4-class</span> models, about
            40k chats a month with a long system prompt. A nightly job tags 200k
            tickets.”
          </blockquote>
          <div className="grid sm:grid-cols-2 sm:divide-x sm:divide-line">
            {lines.map((line) => (
              <div
                key={line.name}
                className="p-6 not-first:pt-0 sm:p-9 sm:not-first:pt-9"
              >
                <h3 className="text-xl font-bold">{line.name}</h3>
                <dl className="mt-4">
                  {line.fields.map((field) => (
                    <div
                      key={field.label}
                      className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-t border-line py-3"
                    >
                      <dt className="text-sm text-muted">{field.label}</dt>
                      <dd className="row-start-2 font-semibold">
                        {field.value}
                      </dd>
                      <dd
                        className={`row-start-2 rounded-square px-2 py-0.5 text-sm font-medium whitespace-nowrap ${originStyles[field.origin].className}`}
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
      </div>
    </section>
  );
}
