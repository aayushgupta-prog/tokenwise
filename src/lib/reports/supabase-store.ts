import { z } from "zod";
import { draftLineSchema } from "@/lib/workload/draft";
import type { Lead, PublicReport, ReportStore } from "./types";

/** The columns the public page may read. Leads are a separate table. */
const PUBLIC_COLUMNS = "id,created_at,prices_checked_on,lines,report";

const storedRow = z.object({
  id: z.string(),
  created_at: z.string(),
  prices_checked_on: z.string(),
  lines: z.array(draftLineSchema),
  report: z
    .object({
      lines: z.array(z.unknown()),
      currentCost: z.number(),
      optimisedCost: z.number(),
      monthlySaving: z.number(),
    })
    .passthrough(),
});

/**
 * Talks to Supabase's REST API with the server's secret key. Row-level
 * security is on for both tables, with no policies, so nothing else can read
 * or write them: the secret key never leaves the server.
 */
export class SupabaseReportStore implements ReportStore {
  constructor(
    private readonly url: string,
    private readonly secretKey: string,
  ) {}

  private headers(extra?: HeadersInit): HeadersInit {
    return {
      apikey: this.secretKey,
      // Legacy service-role keys are JWTs and also need the bearer header.
      ...(this.secretKey.startsWith("eyJ")
        ? { Authorization: `Bearer ${this.secretKey}` }
        : {}),
      "Content-Type": "application/json",
      ...extra,
    };
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(
      `${this.url.replace(/\/+$/, "")}/rest/v1/${path}`,
      {
        ...init,
        signal: AbortSignal.timeout(8_000),
        cache: "no-store",
      },
    );
    if (!response.ok) {
      throw new Error(
        `Supabase answered ${response.status} for ${path.split("?")[0]}`,
      );
    }
    return response;
  }

  async saveReport(report: PublicReport): Promise<void> {
    await this.request("reports", {
      method: "POST",
      headers: this.headers({ Prefer: "return=minimal" }),
      body: JSON.stringify({
        id: report.id,
        created_at: report.createdAt,
        prices_checked_on: report.pricesCheckedOn,
        lines: report.lines,
        report: report.report,
        current_cost: report.report.currentCost,
        optimised_cost: report.report.optimisedCost,
        monthly_saving: report.report.monthlySaving,
      }),
    });
  }

  async getReport(id: string): Promise<PublicReport | null> {
    const response = await this.request(
      `reports?id=eq.${encodeURIComponent(id)}&select=${PUBLIC_COLUMNS}`,
      { method: "GET", headers: this.headers() },
    );
    const rows = z.array(storedRow).parse(await response.json());
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      createdAt: row.created_at,
      pricesCheckedOn: row.prices_checked_on,
      lines: row.lines,
      report: row.report as unknown as PublicReport["report"],
    };
  }

  async saveLead(lead: Lead): Promise<void> {
    await this.request("leads", {
      method: "POST",
      headers: this.headers({ Prefer: "return=minimal" }),
      body: JSON.stringify({
        report_id: lead.reportId,
        intent: lead.intent,
        email: lead.email,
        company: lead.company,
        role: lead.role,
        spend_band: lead.spendBand,
      }),
    });
  }
}
