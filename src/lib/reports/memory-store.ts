import type { Lead, PublicReport, ReportStore } from "./types";

/** Most reports kept at once, so a long-running process cannot grow forever. */
const MAX_REPORTS = 5_000;

/**
 * Keeps reports in this process only: for local runs and browser tests. Reports
 * vanish on restart, so production uses Supabase.
 */
export class MemoryReportStore implements ReportStore {
  private reports = new Map<string, PublicReport>();
  readonly leads: Lead[] = [];

  async saveReport(report: PublicReport): Promise<void> {
    this.reports.set(report.id, structuredClone(report));
    if (this.reports.size > MAX_REPORTS) {
      const oldest = this.reports.keys().next().value;
      if (oldest !== undefined) this.reports.delete(oldest);
    }
  }

  async getReport(id: string): Promise<PublicReport | null> {
    const report = this.reports.get(id);
    return report ? structuredClone(report) : null;
  }

  async saveLead(lead: Lead): Promise<void> {
    this.leads.push({ ...lead });
    if (this.leads.length > MAX_REPORTS) this.leads.shift();
  }
}
