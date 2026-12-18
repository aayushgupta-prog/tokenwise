import type { WorkloadReport } from "@/lib/engine/types";
import type { DraftLine } from "@/lib/workload/draft";

/**
 * A saved report as anyone with its link may see it. It holds the workload and
 * the engine's result, never who asked for it: email and company are leads,
 * kept in their own table and never joined to this.
 */
export interface PublicReport {
  id: string;
  /** ISO time the report was saved. */
  createdAt: string;
  /** The catalogue's price check date when it was worked out. */
  pricesCheckedOn: string;
  lines: DraftLine[];
  report: WorkloadReport;
}

export const LEAD_INTENTS = ["report", "call", "price-alert"] as const;
export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const SPEND_BANDS = [
  { id: "under-1k", name: "Under $1,000 a month" },
  { id: "1k-10k", name: "$1,000 to $10,000 a month" },
  { id: "10k-50k", name: "$10,000 to $50,000 a month" },
  { id: "over-50k", name: "Over $50,000 a month" },
] as const;
export type SpendBand = (typeof SPEND_BANDS)[number]["id"];

export interface Lead {
  reportId: string;
  intent: LeadIntent;
  email: string;
  company: string | null;
  role: string | null;
  spendBand: SpendBand | null;
}

/** Where reports and leads live. Supabase in production, memory in tests. */
export interface ReportStore {
  saveReport(report: PublicReport): Promise<void>;
  /** Null when no report has this id. */
  getReport(id: string): Promise<PublicReport | null>;
  saveLead(lead: Lead): Promise<void>;
}
