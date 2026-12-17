import Link from "next/link";
import { site } from "@/config/site";

/** Three requests: the same prefix on each, a different ending. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(0 ${row * 7})`}>
          <rect width="6" height="6" rx="1" fill="var(--color-accent)" />
          <rect x="7" width="6" height="6" rx="1" fill="var(--color-accent)" />
          {row !== 1 && (
            <rect x="14" width="6" height="6" rx="1" fill="var(--color-ink)" />
          )}
        </g>
      ))}
    </svg>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-3 font-display text-xl font-medium tracking-tight"
    >
      <LogoMark className="size-5" />
      {site.name}
    </Link>
  );
}
