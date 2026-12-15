import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction, site } from "@/config/site";

export function Hero() {
  return (
    <section className="wrap grid gap-x-10 gap-y-7 pt-12 pb-10 md:pt-16 lg:grid-cols-12 lg:items-end lg:pb-12">
      <h1 className="max-w-[12ch] text-display sm:max-w-none lg:col-span-8">
        See what your LLM bill <br className="max-sm:hidden" />
        should be
      </h1>
      <div className="lg:col-span-4">
        <p className="max-w-[44ch] text-lead text-muted">{site.description}</p>
        <ButtonLink href={primaryAction.href} className="mt-6 w-full sm:w-auto">
          {primaryAction.label}
        </ButtonLink>
      </div>
    </section>
  );
}
