import { ButtonLink } from "@/components/ui/button-link";
import { navLinks, primaryAction, site } from "@/config/site";
import { Logo } from "./logo";

const linkClass =
  "inline-flex min-h-11 items-center text-muted decoration-faint decoration-1 underline-offset-6 transition-colors duration-150 hover:text-ink hover:underline";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="wrap grid gap-x-10 gap-y-10 pt-14 pb-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-4 max-w-[42ch] text-muted">{site.description}</p>
          <ButtonLink
            href={primaryAction.href}
            size="compact"
            tone="quiet"
            className="mt-6 max-sm:w-full"
          >
            {primaryAction.label}
          </ButtonLink>
        </div>
        <nav aria-label="Footer" className="lg:col-span-4 lg:col-start-7">
          <p className="annotation">On the home page</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-8">
            {navLinks.map(({ id, label }) => (
              <li key={id}>
                <a href={`/#${id}`} className={linkClass}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-2">
          <p className="annotation">Tool</p>
          <ul className="mt-2">
            <li>
              <a href={primaryAction.href} className={linkClass}>
                Estimate
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-line py-6 text-sm text-faint sm:flex-row sm:justify-between">
        <p>
          A free tool from {site.company}, a fictional company created for a web
          development assignment.
        </p>
        <p>
          Prices are list prices from each provider&apos;s own pricing page.
        </p>
      </div>
    </footer>
  );
}
