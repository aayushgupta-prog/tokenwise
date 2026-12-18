import "server-only";
import { RateLimiter } from "@/lib/limits/rate-limiter";
import { limitStore } from "@/lib/limits/server";
import { resendSender } from "./email";
import { MemoryReportStore } from "./memory-store";
import { createReportService } from "./service";
import { SupabaseReportStore } from "./supabase-store";
import type { ReportStore } from "./types";

/**
 * Supabase when its URL and secret key are set. `REPORT_STORE=memory` keeps
 * reports in this process for local runs and browser tests, and is the default
 * under `next dev`. With neither, saving is off and the page hides it.
 */
function storeFromEnv(): ReportStore | null {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, REPORT_STORE } = process.env;
  if (REPORT_STORE === "memory") return sharedMemoryStore();
  if (SUPABASE_URL && SUPABASE_SECRET_KEY) {
    return new SupabaseReportStore(SUPABASE_URL, SUPABASE_SECRET_KEY);
  }
  if (process.env.NODE_ENV === "development") return sharedMemoryStore();
  return null;
}

/**
 * Next.js loads this module once for route handlers and again for pages, so a
 * plain module-level store would give each its own empty copy. One per process.
 */
function sharedMemoryStore(): MemoryReportStore {
  const holder = globalThis as { tokenwiseReports?: MemoryReportStore };
  holder.tokenwiseReports ??= new MemoryReportStore();
  return holder.tokenwiseReports;
}

const { RESEND_API_KEY, EMAIL_FROM } = process.env;

export const reports = createReportService({
  store: storeFromEnv(),
  sendEmail:
    RESEND_API_KEY && EMAIL_FROM
      ? resendSender(RESEND_API_KEY, EMAIL_FROM)
      : null,
  saveLimiter: new RateLimiter(limitStore, "save", {
    perMinute: 10,
    perDay: 100,
  }),
  leadLimiter: new RateLimiter(limitStore, "lead", {
    perMinute: 3,
    perDay: 10,
  }),
});

/** The public address of this site, for links in emails and share tags. */
export function siteOrigin(request?: Request): string {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  return request ? new URL(request.url).origin : "http://localhost:3000";
}
