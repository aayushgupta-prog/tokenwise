import { ImageResponse } from "next/og";
import {
  ShareCard,
  cardColours,
  cardSize,
} from "@/components/share/share-card";
import { site } from "@/config/site";

export const alt = `${site.name}: ${site.tagline}`;
export const size = cardSize;
export const contentType = "image/png";

/** The share image for every page except a saved report, which draws its own. */
export default function Image() {
  return new ImageResponse(
    <ShareCard>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ fontSize: 92, letterSpacing: -3, lineHeight: 1.05 }}>
          {site.tagline}
        </div>
        <div style={{ fontSize: 34, color: cardColours.muted }}>
          Free, no sign-up. For teams paying for LLM APIs.
        </div>
      </div>
    </ShareCard>,
    size,
  );
}
