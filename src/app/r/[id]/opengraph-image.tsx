import { ImageResponse } from "next/og";
import {
  ShareCard,
  cardColours,
  cardSize,
} from "@/components/share/share-card";
import { site } from "@/config/site";
import type { WorkloadReport } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format/money";
import { isEfficient } from "@/lib/report/explain";
import { loadReport } from "./report";

export const alt = `A ${site.name} LLM cost report`;
export const size = cardSize;
export const contentType = "image/png";

/** The label, the large figure and the line under it. */
function cardText(report: WorkloadReport): [string, string, string] {
  const { currentCost, optimisedCost, monthlySaving, annualSaving } = report;
  if (isEfficient(report)) {
    return [
      "Already close to the cheapest",
      formatUsd(optimisedCost),
      "a month after the changes it found",
    ];
  }
  const change = `${formatUsd(currentCost)} → ${formatUsd(optimisedCost)} a month`;
  return report.band === "low"
    ? ["Saving per month", formatUsd(monthlySaving), change]
    : ["Saving per year", formatUsd(annualSaving), change];
}

/** Today's bill and the new one as two bars. */
function Bars({ report }: { report: WorkloadReport }) {
  const ratio =
    report.currentCost > 0 ? report.optimisedCost / report.currentCost : 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div
        style={{
          display: "flex",
          width: "100%",
          height: 14,
          borderRadius: 7,
          background: cardColours.fresh,
        }}
      />
      <div style={{ display: "flex", width: "100%", height: 14 }}>
        <div
          style={{
            width: `${Math.max(1, ratio * 100)}%`,
            borderRadius: 7,
            background: cardColours.ink,
          }}
        />
      </div>
    </div>
  );
}

/** The saving in large type, with today's and the new bill as two bars. */
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = (await loadReport(id))?.report;
  const [label, figure, detail] = report ? cardText(report) : [];

  return new ImageResponse(
    <ShareCard figure={report && <Bars report={report} />}>
      {report ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 34, color: cardColours.muted }}>{label}</div>
          <div style={{ fontSize: 132, letterSpacing: -4, lineHeight: 1 }}>
            {figure}
          </div>
          <div style={{ fontSize: 34, color: cardColours.muted }}>{detail}</div>
        </div>
      ) : (
        <div style={{ fontSize: 72 }}>{site.tagline}</div>
      )}
    </ShareCard>,
    {
      ...size,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
