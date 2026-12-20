import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction } from "@/config/site";
import { PromptEcho } from "./prompt-echo";

const PROMPT =
  "You are a friendly and careful support assistant. Follow the refund policy below, answer in the customer’s language, and never share internal notes.";

export function Closing() {
  return (
    <section className="overflow-hidden border-t border-line pt-16 pb-24 md:pt-24 md:pb-32">
      <div className="wrap">
        <PromptEcho prompt={PROMPT} />
        <div className="mt-6 grid gap-x-10 gap-y-8 md:mt-10 lg:grid-cols-12 lg:items-end">
          <h2 className="text-display lg:col-span-8">
            You have paid for this prompt before
          </h2>
          <div className="lg:col-span-4">
            <p className="max-w-[40ch] text-lead text-muted">
              Find out how many times. It takes one short form and no account.
            </p>
            <ButtonLink
              href={primaryAction.href}
              className="mt-6 w-full sm:w-auto"
            >
              {primaryAction.label}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
