const wholeDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Cents only where they matter, so small bills do not round to $0. */
export function formatUsd(value: number): string {
  return value >= 100 ? wholeDollars.format(value) : cents.format(value);
}

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
});

/** 0.254 becomes "25%". Shares under 1% stay visible as "<1%". */
export function formatShare(share: number): string {
  if (share > 0 && share < 0.01) return "<1%";
  return percent.format(share);
}
