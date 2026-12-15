import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction } from "@/config/site";

const PROMPT =
  "You are a friendly and careful support assistant. Follow the refund policy below, answer in the customer’s language, and never share internal notes.";

/**
 * The same line again, fading out. These are a pattern, not text to read, so
 * they are drawn as generated content.
 */
const ECHO_OPACITY = [0.34, 0.27, 0.2, 0.14, 0.09, 0.05];

export function Closing() {
  return (
    <section className="overflow-hidden border-t border-line pt-16 pb-24 md:pt-24 md:pb-32">
      <div className="wrap">
        <div
          aria-hidden="true"
          className="font-display text-[clamp(1.5rem,0.9rem+2.6vw,3.25rem)] leading-[1.22] tracking-tight whitespace-nowrap select-none"
        >
          <div className="text-mint">{PROMPT}</div>
          {ECHO_OPACITY.map((opacity) => (
            <div
              key={opacity}
              data-copy={PROMPT}
              className="text-muted before:content-[attr(data-copy)]"
              style={{ opacity }}
            />
          ))}
        </div>
        <div className="mt-6 grid gap-x-10 gap-y-8 md:mt-10 lg:grid-cols-12 lg:items-end">
          <h2 className="text-display lg:col-span-8">
            You have paid for this prompt before
          </h2>
          <div className="lg:col-span-4">
            <p className="max-w-[40ch] text-lead text-muted">
              Find out how many times. It takes four sliders and no account.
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
