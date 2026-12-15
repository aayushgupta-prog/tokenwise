import { navLinks, site } from "@/config/site";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line-strong">
      <div className="wrap grid gap-x-10 gap-y-8 py-12 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-3 max-w-[46ch] text-muted">
            A free tool from {site.company}, a fictional company created for a
            web development assignment.
          </p>
        </div>
        <nav aria-label="Footer" className="lg:col-span-7">
          <ul className="grid grid-cols-2 gap-x-8 sm:flex sm:flex-wrap lg:justify-end">
            {navLinks.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`/#${id}`}
                  className="inline-flex min-h-11 items-center text-muted decoration-mint decoration-2 underline-offset-6 transition-colors duration-150 hover:text-ink hover:underline"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
