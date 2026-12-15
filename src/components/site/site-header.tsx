import { navLinks } from "@/config/site";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="wrap flex items-center justify-between gap-6 py-4">
      <Logo />
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex gap-7">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="inline-flex min-h-11 items-center font-medium decoration-2 underline-offset-6 hover:underline"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
