import { describe, expect, it } from "vitest";
import { optimiseWorkload } from "@/lib/engine/optimise";
import { emptyLine, validateDraft } from "@/lib/workload/draft";
import { reportEmail } from "./email";
import type { PublicReport } from "./types";

function report(label: string, requestsPerMonth = "40000"): PublicReport {
  const lines = [
    {
      ...emptyLine("a"),
      label,
      modelId: "gpt-6.3-astra",
      requestsPerMonth,
      inputTokens: "3000",
      outputTokens: "400",
    },
  ];
  const checked = validateDraft({ description: "", lines });
  if (!checked.ok) throw new Error("bad fixture");
  return {
    id: "abcdefghijkl",
    createdAt: "2026-12-18T10:00:00.000Z",
    pricesCheckedOn: "2026-12-16",
    lines,
    report: optimiseWorkload(checked.lines),
  };
}

const URL = "https://tokenwise.example/r/abcdefghijkl";

describe("reportEmail", () => {
  it("links to the report and states the two bills", () => {
    const email = reportEmail(
      "dana@acme.example",
      "report",
      report("Bot"),
      URL,
    );
    expect(email.to).toBe("dana@acme.example");
    expect(email.text).toContain(URL);
    expect(email.text).toMatch(/Today: \$[\d,.]+ a month/);
    expect(email.html).toContain(`href="${URL}"`);
  });

  it("words each request for what was asked", () => {
    const fixture = report("Bot");
    expect(reportEmail("a@b.example", "call", fixture, URL).subject).toContain(
      "call",
    );
    expect(
      reportEmail("a@b.example", "price-alert", fixture, URL).text,
    ).toContain("price of a model");
  });

  it("never invents a saving it did not find", () => {
    const fixture = report("Bot");
    const email = reportEmail("a@b.example", "report", fixture, URL);
    expect(email.text).not.toContain("NaN");
    expect(email.text).toContain("a month");
  });

  it("does not call a small but wasteful bill close to the cheapest", () => {
    const fixture = report("Bot", "1000");
    expect(fixture.report.band).toBe("low");
    const { text } = reportEmail("a@b.example", "report", fixture, URL);
    expect(text).not.toContain("close to the cheapest");
    expect(text).toContain("a month to save");
  });

  it("escapes anything that reaches the HTML", () => {
    const email = reportEmail(
      "a@b.example",
      "report",
      report("Bot"),
      `${URL}"><script>`,
    );
    expect(email.html).not.toContain("<script>");
  });
});
