"use client";

import { Check, Copy } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { inputClass } from "@/components/estimate/line-editor";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { WorkloadReport } from "@/lib/engine/types";
import {
  MAX_COMPANY_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_ROLE_LENGTH,
} from "@/lib/reports/limits";
import { SPEND_BANDS, type LeadIntent } from "@/lib/reports/types";
import type { DraftLine } from "@/lib/workload/draft";

export const KEEP_REPORT_ID = "keep-report";

interface KeepReportProps {
  report: WorkloadReport;
  lines: readonly DraftLine[];
  /** False when this deployment cannot send email: the copy then promises none. */
  emailEnabled: boolean;
}

type Saved = { id: string; url: string };

type Refusal = {
  ok: false;
  reason: string;
  retryAfterSeconds?: number;
};

/** What each band of saving asks the visitor, and what the button says. */
function askFor(band: WorkloadReport["band"], emailEnabled: boolean) {
  const sendsLink = emailEnabled
    ? " We email you the link to this report now."
    : "";
  const asks: Record<
    WorkloadReport["band"],
    { intent: LeadIntent; title: string; body: string; action: string }
  > = {
    high: {
      intent: "call",
      title: `Ask ${site.company} for a call`,
      body: `${site.company} will reply by email to find a time.${sendsLink}`,
      action: "Ask for a call",
    },
    moderate: {
      intent: "report",
      title: emailEnabled
        ? "Email me this report"
        : `Hear from ${site.company}`,
      body: emailEnabled
        ? "We send one email with the link to this report."
        : `${site.company} keeps your request with this report and replies by email.`,
      action: emailEnabled ? "Email me the link" : "Send my request",
    },
    low: {
      intent: "price-alert",
      title: "Tell me when prices drop for my stack",
      body: `We email you when a model in this report changes price.${sendsLink}`,
      action: "Notify me",
    },
  };
  return asks[band];
}

function refusalMessage(refusal: Refusal, action: "save" | "send"): string {
  if (refusal.reason === "rate-limited") {
    const minutes = Math.ceil((refusal.retryAfterSeconds ?? 60) / 60);
    return `Too many tries from your connection. Try again in ${minutes === 1 ? "a minute" : `${minutes} minutes`}.`;
  }
  if (refusal.reason === "off") {
    return "Saving reports is turned off on this copy of the site.";
  }
  if (refusal.reason === "invalid" && action === "send") {
    return "Check the email address and try again.";
  }
  return action === "save"
    ? "The report could not be saved. Try again in a moment."
    : "Your request could not be sent. Try again in a moment.";
}

async function post<T>(url: string, body: unknown): Promise<T | Refusal> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await response.json()) as T | Refusal;
  } catch {
    return { ok: false, reason: "network" };
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shown under the results only, so an email is asked for after the visitor
 * has seen what they get. Saving makes a public link; the email, company and
 * role go to a separate table and never appear on it.
 */
export function KeepReport({ report, lines, emailEnabled }: KeepReportProps) {
  const id = useId();
  const ask = askFor(report.band, emailEnabled);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sent, setSent] = useState<{
    email: string;
    emailSent: boolean;
  } | null>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const emailField = useRef<HTMLInputElement>(null);

  async function ensureSaved(): Promise<Saved | Refusal> {
    if (saved) return saved;
    const result = await post<{ ok: true } & Saved>("/api/reports", { lines });
    if (result.ok) {
      const next = { id: result.id, url: result.url };
      setSaved(next);
      return next;
    }
    return result;
  }

  async function createLink() {
    setSaving(true);
    setSaveError(null);
    const result = await ensureSaved();
    setSaving(false);
    if ("reason" in result) setSaveError(refusalMessage(result, "save"));
    else requestAnimationFrame(() => linkField.current?.select());
  }

  async function copyLink() {
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard refused: select the text so the visitor can copy it.
      linkField.current?.select();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    setSendError(null);
    if (!EMAIL_PATTERN.test(email)) {
      setEmailError("Enter an email address, such as dana@company.com.");
      emailField.current?.focus();
      return;
    }
    setEmailError(null);
    setSending(true);
    const target = await ensureSaved();
    if ("reason" in target) {
      setSending(false);
      setSendError(refusalMessage(target, "save"));
      return;
    }
    const result = await post<{ ok: true; emailSent: boolean }>("/api/leads", {
      reportId: target.id,
      intent: ask.intent,
      email,
      company: String(data.get("company") ?? ""),
      role: String(data.get("role") ?? ""),
      spendBand: String(data.get("spendBand") ?? ""),
      website: String(data.get("website") ?? ""),
    });
    setSending(false);
    if (result.ok) setSent({ email, emailSent: result.emailSent });
    else setSendError(refusalMessage(result, "send"));
  }

  const field = (name: string) => `${id}-${name}`;

  return (
    <section
      id={KEEP_REPORT_ID}
      aria-labelledby={field("title")}
      tabIndex={-1}
      className="mt-16 grid scroll-mt-24 gap-x-12 gap-y-10 outline-none lg:grid-cols-12"
    >
      <div className="lg:col-span-5">
        <h2 id={field("title")} className="font-display text-title text-ink">
          Keep this report
        </h2>
        <p className="mt-3 max-w-[44ch] text-muted">
          A link anyone can open. It shows your lines and the savings, and never
          your email or company.
        </p>
        {saved ? (
          <div className="mt-6">
            <label
              htmlFor={field("link")}
              className="text-[0.9375rem] font-medium text-ink"
            >
              Link to this report
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                ref={linkField}
                id={field("link")}
                type="text"
                readOnly
                value={saved.url}
                onFocus={(event) => event.currentTarget.select()}
                className={`${inputClass} min-w-0 tabular-nums`}
              />
              <Button onClick={copyLink} className="shrink-0">
                {copied ? (
                  <Check aria-hidden="true" className="size-4" />
                ) : (
                  <Copy aria-hidden="true" className="size-4" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="mt-3 text-sm">
              <a
                href={saved.url}
                className="font-medium text-accent-ink underline underline-offset-4 hover:text-ink"
              >
                Open the shared report
              </a>
            </p>
          </div>
        ) : (
          <Button
            tone="quiet"
            onClick={createLink}
            disabled={saving}
            className="mt-6"
          >
            {saving ? "Saving…" : "Create a share link"}
          </Button>
        )}
        <p
          role="status"
          className="mt-3 text-[0.9375rem] text-alert empty:mt-0"
        >
          {saveError}
        </p>
      </div>

      <div className="sheet p-6 sm:p-8 lg:col-span-7">
        <h3 className="text-title text-ink">{ask.title}</h3>
        <p className="mt-2 max-w-[52ch] text-muted">{ask.body}</p>

        {sent ? (
          <p role="status" className="message-in mt-6 text-ink">
            {sent.emailSent
              ? `Done. The link is on its way to ${sent.email}.`
              : emailEnabled
                ? "We have your request, but the email did not go out. Keep the link to this report instead."
                : `${site.company} has your request. Keep the link to this report: no email is sent from this copy of the site.`}
          </p>
        ) : (
          <form
            noValidate
            onSubmit={submit}
            className="relative mt-6 grid gap-5 sm:grid-cols-2"
          >
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor={field("email")}
                className="text-[0.9375rem] font-medium text-ink"
              >
                Work email
              </label>
              <input
                ref={emailField}
                id={field("email")}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                maxLength={MAX_EMAIL_LENGTH}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? field("email-error") : undefined}
                className={inputClass}
              />
              {emailError && (
                <p
                  id={field("email-error")}
                  className="message-in text-sm text-alert"
                >
                  {emailError}
                </p>
              )}
            </div>
            <Optional
              id={field("company")}
              name="company"
              label="Company"
              autoComplete="organization"
              maxLength={MAX_COMPANY_LENGTH}
            />
            <Optional
              id={field("role")}
              name="role"
              label="Role"
              autoComplete="organization-title"
              maxLength={MAX_ROLE_LENGTH}
            />
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor={field("spend")}
                className="text-[0.9375rem] font-medium text-ink"
              >
                Monthly LLM spend <span className="text-faint">(optional)</span>
              </label>
              <select
                id={field("spend")}
                name="spendBand"
                defaultValue=""
                className={inputClass}
              >
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.name}
                  </option>
                ))}
              </select>
            </div>
            {/* Left empty by people, who never see it; filled in by bots. */}
            <div
              aria-hidden="true"
              className="absolute -left-[9999px] size-px overflow-hidden"
            >
              <label>
                Website
                <input
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" tone="primary" disabled={sending}>
                {sending ? "Sending…" : ask.action}
              </Button>
              <p className="mt-3 text-sm text-faint">
                Used only to answer this request.
              </p>
              <p
                role="alert"
                className="mt-3 text-[0.9375rem] text-alert empty:mt-0"
              >
                {sendError}
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Optional({
  id,
  name,
  label,
  autoComplete,
  maxLength,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  maxLength: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9375rem] font-medium text-ink">
        {label} <span className="text-faint">(optional)</span>
      </label>
      <input
        id={id}
        name={name}
        type="text"
        autoComplete={autoComplete}
        maxLength={maxLength}
        className={inputClass}
      />
    </div>
  );
}
