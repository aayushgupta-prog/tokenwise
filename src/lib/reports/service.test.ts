import { describe, expect, it, vi } from "vitest";
import { emptyLine, type DraftLine } from "@/lib/workload/draft";
import type { EmailSender } from "./email";
import { MemoryReportStore } from "./memory-store";
import { MemoryLimitStore } from "@/lib/limits/memory";
import { RateLimiter } from "@/lib/limits/rate-limiter";
import type { LimitStore } from "@/lib/limits/types";
import { createReportService, isReportId } from "./service";

const ORIGIN = "https://tokenwise.example";

function line(overrides: Partial<DraftLine> = {}): DraftLine {
  return {
    ...emptyLine("a"),
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    task: "chat",
    quality: "good-enough",
    requestsPerMonth: "40,000",
    inputTokens: "3000",
    outputTokens: "400",
    repeatedInputPercent: "70",
    cachesToday: true,
    ...overrides,
  };
}

function service(
  options: {
    sendEmail?: EmailSender | null;
    store?: MemoryReportStore | null;
    limits?: LimitStore;
  } = {},
) {
  const limits = options.limits ?? new MemoryLimitStore();
  const store =
    options.store === undefined ? new MemoryReportStore() : options.store;
  const reports = createReportService({
    store,
    sendEmail: options.sendEmail ?? null,
    saveLimiter: new RateLimiter(limits, "save", {
      perMinute: 10,
      perDay: 100,
    }),
    leadLimiter: new RateLimiter(limits, "lead", { perMinute: 3, perDay: 10 }),
    now: () => new Date("2026-12-18T10:00:00Z"),
  });
  return { reports, store };
}

const lead = (reportId: string, extra: Record<string, unknown> = {}) => ({
  reportId,
  intent: "report",
  email: "dana@acme.example",
  company: "Acme Ltd",
  role: "CTO",
  spendBand: "1k-10k",
  ...extra,
});

describe("saving a report", () => {
  it("works the figures out on the server and returns a share link", async () => {
    const { reports } = service();
    const saved = await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN);
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;
    expect(isReportId(saved.id)).toBe(true);
    expect(saved.url).toBe(`${ORIGIN}/r/${saved.id}`);

    const stored = await reports.get(saved.id);
    expect(stored?.createdAt).toBe("2026-12-18T10:00:00.000Z");
    expect(stored?.report.currentCost).toBeGreaterThan(0);
    expect(stored?.lines[0].label).toBe("Support bot");
  });

  it("ignores totals the browser sends", async () => {
    const { reports } = service();
    const saved = await reports.save(
      "1.1.1.1",
      { lines: [line()], report: { monthlySaving: 1e9 } },
      ORIGIN,
    );
    if (!saved.ok) throw new Error("not saved");
    const stored = await reports.get(saved.id);
    expect(stored?.report.monthlySaving).toBeLessThan(1e6);
  });

  it("drops the AI's guess markers, which mean nothing to a reader", async () => {
    const { reports } = service();
    const saved = await reports.save(
      "1.1.1.1",
      { lines: [line({ inferred: ["inputTokens"] })] },
      ORIGIN,
    );
    if (!saved.ok) throw new Error("not saved");
    expect((await reports.get(saved.id))?.lines[0].inferred).toEqual([]);
  });

  it.each([
    ["no lines", { lines: [] }],
    ["a broken line", { lines: [line({ requestsPerMonth: "lots" })] }],
    ["an unknown model", { lines: [line({ modelId: "gpt-0" })] }],
    ["not an object", "lines"],
  ])("refuses %s", async (_name, body) => {
    const { reports } = service();
    expect(await reports.save("1.1.1.1", body, ORIGIN)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("is off without a store", async () => {
    const { reports } = service({ store: null });
    expect(reports.enabled).toBe(false);
    expect(await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN)).toEqual({
      ok: false,
      reason: "off",
    });
  });

  it("limits each address", async () => {
    const { reports } = service();
    for (let i = 0; i < 10; i += 1)
      await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN);
    const refused = await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN);
    expect(refused).toMatchObject({ ok: false, reason: "rate-limited" });
    expect(
      await reports.save("2.2.2.2", { lines: [line()] }, ORIGIN),
    ).toMatchObject({ ok: true });
  });
});

describe("leads", () => {
  async function saved() {
    const sendEmail = vi.fn<EmailSender>(async () => ({ sent: true }));
    const { reports, store } = service({ sendEmail });
    const result = await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN);
    if (!result.ok) throw new Error("not saved");
    return { reports, store, sendEmail, id: result.id };
  }

  it("stores the lead and emails the link to the report", async () => {
    const { reports, store, sendEmail, id } = await saved();
    expect(await reports.lead("1.1.1.1", lead(id), ORIGIN)).toEqual({
      ok: true,
      emailSent: true,
    });
    expect(store?.leads).toEqual([
      {
        reportId: id,
        intent: "report",
        email: "dana@acme.example",
        company: "Acme Ltd",
        role: "CTO",
        spendBand: "1k-10k",
      },
    ]);
    const email = sendEmail.mock.calls[0][0];
    expect(email.to).toBe("dana@acme.example");
    expect(email.text).toContain(`${ORIGIN}/r/${id}`);
  });

  it("keeps email and company out of the public report", async () => {
    const { reports, id } = await saved();
    await reports.lead("1.1.1.1", lead(id), ORIGIN);
    const published = JSON.stringify(await reports.get(id));
    expect(published).not.toContain("dana@acme.example");
    expect(published).not.toContain("Acme Ltd");
    expect(published).not.toContain("CTO");
  });

  it("takes the optional fields as optional", async () => {
    const { reports, store, id } = await saved();
    const result = await reports.lead(
      "1.1.1.1",
      { reportId: id, intent: "price-alert", email: " dana@acme.example " },
      ORIGIN,
    );
    expect(result).toEqual({ ok: true, emailSent: true });
    expect(store?.leads[0]).toMatchObject({
      email: "dana@acme.example",
      company: null,
      role: null,
      spendBand: null,
    });
  });

  it("says plainly when no email could be sent", async () => {
    const { reports } = service({ sendEmail: null });
    const result = await reports.save("1.1.1.1", { lines: [line()] }, ORIGIN);
    if (!result.ok) throw new Error("not saved");
    expect(await reports.lead("1.1.1.1", lead(result.id), ORIGIN)).toEqual({
      ok: true,
      emailSent: false,
    });
  });

  it.each([
    ["a bad email", { email: "dana" }],
    ["a long company", { company: "x".repeat(101) }],
    ["an unknown spend band", { spendBand: "lots" }],
    ["an unknown intent", { intent: "newsletter" }],
    ["the hidden field filled in", { website: "https://spam.example" }],
  ])("refuses %s", async (_name, extra) => {
    const { reports, store, id } = await saved();
    expect(await reports.lead("1.1.1.1", lead(id, extra), ORIGIN)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(store?.leads).toHaveLength(0);
  });

  it("refuses a report that does not exist", async () => {
    const { reports, store } = await saved();
    expect(await reports.lead("1.1.1.1", lead("AAAAAAAAAAAA"), ORIGIN)).toEqual(
      { ok: false, reason: "not-found" },
    );
    expect(store?.leads).toHaveLength(0);
  });

  it("limits each address to three a minute", async () => {
    const { reports, id } = await saved();
    for (let i = 0; i < 3; i += 1)
      await reports.lead("1.1.1.1", lead(id), ORIGIN);
    expect(await reports.lead("1.1.1.1", lead(id), ORIGIN)).toMatchObject({
      ok: false,
      reason: "rate-limited",
    });
  });
});

describe("reading a report", () => {
  it("returns nothing for ids that could never exist", async () => {
    const { reports } = service();
    expect(await reports.get("../../etc")).toBeNull();
    expect(await reports.get("AAAAAAAAAAAA")).toBeNull();
  });
});

describe("when the rate-limit store cannot be reached", () => {
  const broken: LimitStore = {
    take: () =>
      Promise.reject(
        new Error("Supabase answered 503 for rpc/take_rate_limit"),
      ),
    reserveSpend: () => Promise.reject(new Error("down")),
    settleSpend: () => Promise.reject(new Error("down")),
    spent: () => Promise.reject(new Error("down")),
  };

  it("refuses a save rather than skipping the limit, and stores nothing", async () => {
    const { reports, store } = service({ limits: broken });
    if (!store) throw new Error("store expected");
    const saved = vi.spyOn(store, "saveReport");
    expect(
      await reports.save("1.1.1.1", { lines: [line()] }, "https://x.example"),
    ).toEqual({ ok: false, reason: "failed" });
    expect(saved).not.toHaveBeenCalled();
  });

  it("refuses a lead rather than skipping the limit", async () => {
    const { reports, store } = service({ limits: broken });
    expect(store).not.toBeNull();
    expect(
      await reports.lead("1.1.1.1", lead("AAAAAAAAAAAA"), "https://x.example"),
    ).toEqual({ ok: false, reason: "failed" });
    expect(store?.leads).toHaveLength(0);
  });
});
