import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { formatUsd } from "@/lib/format/money";
import { loadReport } from "./report";

export const alt = `A ${site.name} LLM cost report`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const colours = {
  ground: "#15151e",
  surface: "#1d1d28",
  line: "#2e2e3b",
  ink: "#ededf3",
  muted: "#b9b9c4",
  faint: "#8c8c99",
  accent: "#4f5fe6",
  accentInk: "#9aa5f7",
  fresh: "#6b6b80",
};

/** The saving in large type, with today's and the new bill as two bars. */
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const saved = await loadReport(id);
  const report = saved?.report;
  const low = report?.band === "low";
  const ratio =
    report && report.currentCost > 0
      ? report.optimisedCost / report.currentCost
      : 1;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: colours.ground,
        color: colours.ink,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", width: 30, gap: 3 }}>
          {[
            colours.accent,
            colours.accent,
            colours.ink,
            colours.accent,
            colours.fresh,
            colours.ink,
          ].map((fill, index) => (
            <div
              key={index}
              style={{ width: 8, height: 8, background: fill }}
            />
          ))}
        </div>
        {site.name}
      </div>

      {report ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 34, color: colours.muted }}>
            {low ? "Already close to the cheapest" : "Saving per year"}
          </div>
          <div style={{ fontSize: 132, letterSpacing: -4, lineHeight: 1 }}>
            {low
              ? formatUsd(report.optimisedCost)
              : formatUsd(report.annualSaving)}
          </div>
          <div style={{ fontSize: 34, color: colours.muted }}>
            {low
              ? "a month after the changes it found"
              : `${formatUsd(report.currentCost)} → ${formatUsd(report.optimisedCost)} a month`}
          </div>
        </div>
      ) : (
        <div style={{ fontSize: 72 }}>{site.tagline}</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {report && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                display: "flex",
                width: "100%",
                height: 14,
                borderRadius: 7,
                background: colours.fresh,
              }}
            />
            <div style={{ display: "flex", width: "100%", height: 14 }}>
              <div
                style={{
                  width: `${Math.max(1, ratio * 100)}%`,
                  borderRadius: 7,
                  background: colours.ink,
                }}
              />
            </div>
          </div>
        )}
        <div style={{ fontSize: 24, color: colours.faint, marginTop: 10 }}>
          {`Every price from the provider's own pricing page. A free tool from ${site.company}.`}
        </div>
      </div>
    </div>,
    {
      ...size,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}
