import { Plus } from "lucide-react";
import { sectionIds, site } from "@/config/site";

const questions = [
  {
    question: "Is my data stored?",
    answer:
      "Not until you save a report. A plain-English description is sent to an AI provider to fill in the form; typing the numbers yourself skips that. Saving stores the report’s models, volumes and savings, plus the email you give us. The public link never shows your email or company name.",
  },
  {
    question: "How accurate is this?",
    answer:
      "The arithmetic is exact for the numbers you enter, using published list prices. The result is only as good as your token counts, so check them against your provider’s usage page. Negotiated discounts are not included.",
  },
  {
    question: "Will a cheaper model be good enough?",
    answer:
      "For many tasks, yes, but test it on your own prompts before you switch. We group models by public benchmarks for each task and link the evidence. A benchmark is a reason to run a test, not proof.",
  },
  {
    question: "Do I need to connect an API key?",
    answer:
      "No. You describe the workload or type in the numbers. We never ask for your provider keys or your prompts.",
  },
  {
    question: `What does ${site.company} get out of it?`,
    answer: `${site.company} sells discounted committed capacity and a routing gateway. If your savings are large, the report offers a call. You can ignore it and keep the report.`,
  },
];

export function Questions() {
  return (
    <section
      id={sectionIds.questions}
      className="section-space scroll-mt-4 border-t border-line"
    >
      <div className="wrap grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.7fr]">
        <h2 className="text-title">Questions</h2>
        <div>
          {questions.map(({ question, answer }) => (
            <details
              key={question}
              className="group border-b border-line first:border-t"
            >
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl font-semibold [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  aria-hidden="true"
                  className="size-5 shrink-0 transition-transform duration-200 ease-out group-open:rotate-45 motion-reduce:transition-none"
                />
              </summary>
              <p className="max-w-[62ch] pb-6 text-lg text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
