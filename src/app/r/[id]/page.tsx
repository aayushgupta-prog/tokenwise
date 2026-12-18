import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResultsReport } from "@/components/results/results-report";
import { ButtonLink } from "@/components/ui/button-link";
import { primaryAction, sectionIds, site } from "@/config/site";
import { reportHeadline, reportSummary } from "@/lib/reports/headline";
import { loadReport } from "./report";

export async function generateMetadata({
  params,
}: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const saved = await loadReport(id);
  if (!saved) return { title: "Report not found" };
  const title = reportHeadline(saved.report);
  const description = reportSummary(saved.report);
  return {
    title,
    description,
    // Line names are the visitor's own words: shared by link, not by search.
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "article", siteName: site.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReportPage({
  params,
}: PageProps<"/r/[id]">) {
  const { id } = await params;
  const saved = await loadReport(id);
  if (!saved) notFound();

  return (
    <div className="wrap pt-10 pb-24 sm:pt-14">
      <p className="annotation">A shared {site.name} report</p>
      <h1 className="mt-4 max-w-[22ch] font-display text-headline">
        {reportHeadline(saved.report)}
      </h1>
      <p className="mt-5 max-w-[58ch] text-lead text-muted">
        {reportSummary(saved.report)}
      </p>

      <div className="mt-12 md:mt-16">
        <ResultsReport
          report={saved.report}
          lines={saved.lines}
          shared={{
            createdAt: saved.createdAt,
            pricesCheckedOn: saved.pricesCheckedOn,
          }}
        />
      </div>

      <section
        aria-labelledby="own-report"
        className="panel mt-16 grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:p-10"
      >
        <div className="lg:col-span-8">
          <h2 id="own-report" className="font-display text-title text-ink">
            What would your bill be?
          </h2>
          <p className="mt-3 max-w-[56ch] text-muted">
            Describe your own workload in a sentence or fill in the form. It is
            free and needs no sign-up.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:col-span-4 lg:justify-end">
          <ButtonLink href={primaryAction.href}>
            {primaryAction.label}
          </ButtonLink>
          <ButtonLink
            href={`/#${sectionIds.trust}`}
            tone="ghost"
            size="compact"
          >
            How the estimate works
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
