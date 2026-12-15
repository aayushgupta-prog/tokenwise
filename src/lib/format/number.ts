const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  compactDisplay: "long",
  maximumSignificantDigits: 3,
});
const full = new Intl.NumberFormat("en-US");

/** 72_000_000 becomes "72 million". Use in sentences. */
export function formatCompact(value: number): string {
  return value < 10_000 ? full.format(value) : compact.format(value);
}

/** 40_000 becomes "40,000". Use next to controls and in tables. */
export function formatFull(value: number): string {
  return full.format(value);
}
