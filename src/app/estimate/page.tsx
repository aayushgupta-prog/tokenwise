import type { Metadata } from "next";
import { WorkloadBuilder } from "@/components/estimate/workload-builder";
import { reports } from "@/lib/reports/server";

export const metadata: Metadata = {
  title: "Estimate your LLM bill",
  description:
    "Describe your LLM workload in plain English or fill in the form, then see what it costs today and what it could cost.",
};

export default function EstimatePage() {
  return (
    <div className="wrap pt-10 pb-24 sm:pt-14">
      <p className="annotation">Saved in this browser as you type</p>
      <h1 className="mt-4 max-w-[18ch] font-display text-headline">
        Estimate your LLM bill
      </h1>
      <p className="mt-5 max-w-[58ch] text-lead text-muted">
        Describe your workload and we fill in the form, or fill it in yourself.
        Every price comes from the provider&apos;s own pricing page.
      </p>
      <div className="mt-12 md:mt-16">
        <WorkloadBuilder
          savingEnabled={reports.enabled}
          emailEnabled={reports.emailEnabled}
        />
      </div>
    </div>
  );
}
