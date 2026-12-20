import { site } from "@/config/site";
import { formatUsd } from "@/lib/format/money";
import { isEfficient } from "@/lib/report/explain";
import type { LeadIntent, PublicReport } from "./types";

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type SendResult =
  { sent: true } | { sent: false; reason: "off" | "failed" };

/** Sends one email. Null when no email service is set up. */
export type EmailSender = (email: Email) => Promise<SendResult>;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function opening(intent: LeadIntent, report: PublicReport): string {
  const { monthlySaving } = report.report;
  if (intent === "call") {
    return `Thanks for asking ${site.company} for a call. Someone from ${site.company} will reply to this address to find a time. The report you asked about is below.`;
  }
  if (intent === "price-alert") {
    return `You are on the list. We will email you when the price of a model in this report changes. Nothing else is sent to this address.`;
  }
  return isEfficient(report.report)
    ? `Your setup is already close to the cheapest that meets your needs: we found ${formatUsd(monthlySaving)} a month to save.`
    : `We found ${formatUsd(monthlySaving)} a month to save on your LLM bill.`;
}

const SUBJECTS: Record<LeadIntent, (report: PublicReport) => string> = {
  report: ({ report }) =>
    report.band === "low"
      ? "Your LLM cost report"
      : `Your LLM cost report: ${formatUsd(report.monthlySaving)} a month to save`,
  call: () => `Your call request with ${site.company}`,
  "price-alert": () => "You will hear when your models get cheaper",
};

/** The one email the site sends: a link back to the saved report. */
export function reportEmail(
  to: string,
  intent: LeadIntent,
  report: PublicReport,
  reportUrl: string,
): Email {
  const { currentCost, optimisedCost } = report.report;
  const lines = [
    opening(intent, report),
    "",
    `Today: ${formatUsd(currentCost)} a month`,
    `After the changes: ${formatUsd(optimisedCost)} a month`,
    "",
    `Your report: ${reportUrl}`,
    "",
    `Anyone with the link can open the report. It never shows your email or company.`,
    "",
    `${site.name}, a free tool from ${site.company}`,
  ];
  const text = lines.join("\n");
  const html = lines
    .map((line) =>
      line === ""
        ? ""
        : line.startsWith("Your report: ")
          ? `<p><a href="${escapeHtml(reportUrl)}">Open your report</a></p>`
          : `<p>${escapeHtml(line)}</p>`,
    )
    .filter(Boolean)
    .join("\n");
  return { to, subject: SUBJECTS[intent](report), text, html };
}

/** Sends through Resend's HTTP API. */
export function resendSender(apiKey: string, from: string): EmailSender {
  return async (email) => {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          html: email.html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) return { sent: true };
      // The address is personal, so only the status is logged.
      console.error(`Email not sent: Resend answered ${response.status}`);
      return { sent: false, reason: "failed" };
    } catch (error) {
      console.error(
        `Email not sent: ${error instanceof Error ? error.name : "unknown error"}`,
      );
      return { sent: false, reason: "failed" };
    }
  };
}
