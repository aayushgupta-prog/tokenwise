import { sectionIds, site } from "@/config/site";

const questions = [
  {
    question: "Is my data stored?",
    answer:
      "We store nothing you enter until you save a report. A plain-English description is sent to Google’s Gemini API to fill in the form, and Google may use it to improve its products; typing the numbers yourself skips that. Saving stores the report’s line names, models, volumes and savings, and anyone with the link can see them. If you leave an email, we store that too. The public link never shows your email or company name.",
  },
  {
    question: "How accurate is this?",
    answer:
      "The arithmetic is exact for the numbers you enter, using published list prices. The result is only as good as your token counts, so check them against your provider’s usage page. Negotiated discounts are not included.",
  },
  {
    question: "Will a cheaper model be good enough?",
    answer:
      "For many tasks, yes, but test it on your own prompts before you switch. We group models by public benchmarks for each task. A benchmark is a reason to run a test, not proof.",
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
    <section id={sectionIds.questions} className="py-28 md:py-40">
      <div className="wrap">
        <h2 className="text-headline">Questions</h2>
        <dl className="mt-12 md:mt-16">
          {questions.map(({ question, answer }) => (
            <div
              key={question}
              className="grid gap-x-10 gap-y-2 border-t border-line py-7 lg:grid-cols-12"
            >
              <dt className="font-display text-xl font-medium lg:col-span-5">
                {question}
              </dt>
              <dd className="max-w-[66ch] text-lg text-muted lg:col-span-7">
                {answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
