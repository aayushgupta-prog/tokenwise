import type { ReactNode } from "react";
import { site } from "@/config/site";

/*
 * The frame every share image uses. The image renderer reads inline styles
 * only, so the colours repeat the ones in globals.css.
 */

export const cardSize = { width: 1200, height: 630 };

export const cardColours = {
  ground: "#15151e",
  ink: "#ededf3",
  muted: "#b9b9c4",
  faint: "#8c8c99",
  accent: "#4f5fe6",
  fresh: "#6b6b80",
};

const logoCells = [
  cardColours.accent,
  cardColours.accent,
  cardColours.ink,
  cardColours.accent,
  cardColours.fresh,
  cardColours.ink,
];

interface ShareCardProps {
  children: ReactNode;
  /** Drawn above the closing line, such as a chart. */
  figure?: ReactNode;
}

export function ShareCard({ children, figure }: ShareCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: cardColours.ground,
        color: cardColours.ink,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", width: 30, gap: 3 }}>
          {logoCells.map((fill, index) => (
            <div
              key={index}
              style={{ width: 8, height: 8, background: fill }}
            />
          ))}
        </div>
        {site.name}
      </div>

      {children}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {figure}
        <div style={{ fontSize: 24, color: cardColours.faint, marginTop: 10 }}>
          {`Every price from the provider's own pricing page. A free tool from ${site.company}.`}
        </div>
      </div>
    </div>
  );
}
