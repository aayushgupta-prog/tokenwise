import { navLinks, site } from "@/config/site";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="on-petrol bg-petrol-deep text-on-petrol">
      <div className="wrap grid gap-8 py-12 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <Logo />
          <p className="mt-3 max-w-[52ch] text-on-petrol-muted">
            A free tool from {site.company}. {site.company} is a fictional
            company, created for a web development assignment.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-col md:flex-row md:gap-7">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-11 items-center decoration-2 underline-offset-6 hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
