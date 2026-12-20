"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

/** Shown when a page fails while loading, such as a saved report during a database outage. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="wrap py-28">
      <h1 className="text-headline">This page did not load</h1>
      <p className="mt-4 max-w-prose text-lead text-muted">
        Something failed on our side. A saved report is not lost: wait a moment
        and try again.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button tone="primary" size="regular" onClick={retry}>
          Try again
        </Button>
        <ButtonLink href="/estimate" tone="quiet">
          Start an estimate
        </ButtonLink>
      </div>
    </section>
  );
}
