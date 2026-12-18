import { z } from "zod";
import { PRICES_CHECKED_ON } from "@/lib/catalogue";
import { optimiseWorkload } from "@/lib/engine/optimise";
import {
  MAX_LINES,
  draftLineSchema,
  validateDraft,
} from "@/lib/workload/draft";
import { reportEmail, type EmailSender } from "./email";
import {
  MAX_COMPANY_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_ROLE_LENGTH,
} from "./limits";
import type { RateLimiter } from "@/lib/limits/rate-limiter";
import type { RateDecision } from "@/lib/limits/types";
import {
  LEAD_INTENTS,
  SPEND_BANDS,
  type PublicReport,
  type ReportStore,
} from "./types";

const ID_PATTERN = /^[A-Za-z0-9_-]{12}$/;

export function isReportId(id: string): boolean {
  return ID_PATTERN.test(id);
}

/** 72 random bits, URL-safe: unguessable, and short enough to share. */
export function newReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return Buffer.from(bytes).toString("base64url");
}

export function reportUrl(origin: string, id: string): string {
  return `${origin.replace(/\/+$/, "")}/r/${id}`;
}

const saveRequest = z.object({
  lines: z.array(draftLineSchema).min(1).max(MAX_LINES),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

const bandIds = SPEND_BANDS.map((band) => band.id) as [
  (typeof SPEND_BANDS)[number]["id"],
  ...(typeof SPEND_BANDS)[number]["id"][],
];

const leadRequest = z.object({
  reportId: z.string().regex(ID_PATTERN),
  intent: z.enum(LEAD_INTENTS),
  email: z.string().trim().max(MAX_EMAIL_LENGTH).pipe(z.email()),
  company: optionalText(MAX_COMPANY_LENGTH),
  role: optionalText(MAX_ROLE_LENGTH),
  spendBand: z
    .union([z.enum(bandIds), z.literal("")])
    .optional()
    .transform((value) => value || null),
  /** Hidden from people; a bot that fills every field fills this too. */
  website: z.string().max(0).optional(),
});

type Refused = {
  ok: false;
  reason: "off" | "invalid" | "rate-limited" | "not-found" | "failed";
  retryAfterSeconds?: number;
};

export type SaveResponse = { ok: true; id: string; url: string } | Refused;
export type LeadResponse = { ok: true; emailSent: boolean } | Refused;

interface ServiceOptions {
  /** Null when no store is set up: saving and leads are then off. */
  store: ReportStore | null;
  /** Null when no email service is set up. */
  sendEmail: EmailSender | null;
  saveLimiter: RateLimiter;
  leadLimiter: RateLimiter;
  now?: () => Date;
}

export function createReportService({
  store,
  sendEmail,
  saveLimiter,
  leadLimiter,
  now = () => new Date(),
}: ServiceOptions) {
  return {
    enabled: store !== null,
    emailEnabled: store !== null && sendEmail !== null,

    /**
     * Saves a report from the lines alone. The server works the figures out
     * again, so a browser cannot publish totals the engine did not produce.
     */
    async save(
      address: string,
      body: unknown,
      origin: string,
    ): Promise<SaveResponse> {
      if (!store) return { ok: false, reason: "off" };
      const allowed = await checkLimit(saveLimiter, address, "Report");
      if (allowed === null) return { ok: false, reason: "failed" };
      if (!allowed.ok)
        return {
          ok: false,
          reason: "rate-limited",
          retryAfterSeconds: allowed.retryAfterSeconds,
        };

      const parsed = saveRequest.safeParse(body);
      if (!parsed.success) return { ok: false, reason: "invalid" };
      const lines = parsed.data.lines.map((line) => ({
        ...line,
        inferred: [],
      }));
      const checked = validateDraft({ description: "", lines });
      if (!checked.ok) return { ok: false, reason: "invalid" };

      const report: PublicReport = {
        id: newReportId(),
        createdAt: now().toISOString(),
        pricesCheckedOn: PRICES_CHECKED_ON,
        lines,
        report: optimiseWorkload(checked.lines),
      };
      try {
        await store.saveReport(report);
      } catch (error) {
        console.error(`Report not saved: ${describe(error)}`);
        return { ok: false, reason: "failed" };
      }
      return { ok: true, id: report.id, url: reportUrl(origin, report.id) };
    },

    /** Records who asked, then emails them the link if email is set up. */
    async lead(
      address: string,
      body: unknown,
      origin: string,
    ): Promise<LeadResponse> {
      if (!store) return { ok: false, reason: "off" };
      const allowed = await checkLimit(leadLimiter, address, "Lead");
      if (allowed === null) return { ok: false, reason: "failed" };
      if (!allowed.ok)
        return {
          ok: false,
          reason: "rate-limited",
          retryAfterSeconds: allowed.retryAfterSeconds,
        };

      const parsed = leadRequest.safeParse(body);
      if (!parsed.success) return { ok: false, reason: "invalid" };
      const { reportId, intent, email, company, role, spendBand } = parsed.data;
      const lead = { reportId, intent, email, company, role, spendBand };

      let report: PublicReport | null;
      try {
        report = await store.getReport(lead.reportId);
        if (report) await store.saveLead(lead);
      } catch (error) {
        console.error(`Lead not saved: ${describe(error)}`);
        return { ok: false, reason: "failed" };
      }
      if (!report) return { ok: false, reason: "not-found" };

      if (!sendEmail) return { ok: true, emailSent: false };
      const result = await sendEmail(
        reportEmail(
          lead.email,
          lead.intent,
          report,
          reportUrl(origin, report.id),
        ),
      );
      return { ok: true, emailSent: result.sent };
    },

    async get(id: string): Promise<PublicReport | null> {
      if (!store || !isReportId(id)) return null;
      return store.getReport(id);
    },
  };
}

export type ReportService = ReturnType<typeof createReportService>;

/**
 * The limiter's answer, or null when the store could not be reached. Callers
 * then refuse the request: a limit that cannot be checked is not lifted.
 */
async function checkLimit(
  limiter: RateLimiter,
  address: string,
  what: string,
): Promise<RateDecision | null> {
  try {
    return await limiter.check(address);
  } catch (error) {
    console.error(
      `${what} refused, rate limit unavailable: ${describe(error)}`,
    );
    return null;
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : "unknown error";
}
