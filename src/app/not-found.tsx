import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="wrap section-space">
      <h1 className="text-title">This page does not exist</h1>
      <p className="mt-4 max-w-prose text-lead text-muted">
        The link may be mistyped, or the report it pointed to was removed.
      </p>
      <ButtonLink href="/" className="mt-8">
        Go to the start page
      </ButtonLink>
    </section>
  );
}
