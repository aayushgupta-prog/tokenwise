import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction, site } from "@/config/site";

export function Hero() {
  return (
    <section className="wrap grid gap-x-12 gap-y-6 pt-8 pb-10 md:pt-12 md:pb-14 lg:grid-cols-[1.45fr_1fr] lg:items-end">
      <h1 className="max-w-[13ch] text-display">{site.tagline}</h1>
      <div>
        <p className="max-w-[46ch] text-lead text-muted">{site.description}</p>
        <ButtonLink href={primaryAction.href} className="mt-6 w-full sm:w-auto">
          {primaryAction.label}
        </ButtonLink>
      </div>
    </section>
  );
}
