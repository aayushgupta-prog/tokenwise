/**
 * Google allows only its paid tier to serve visitors in the European Economic
 * Area, Switzerland and the United Kingdom. This site uses the free tier, so
 * the AI helper is held back there. Remove this check once billing is on.
 * https://aistudio.google.com/docs/terms#use-restrictions
 */
const PAID_TIER_ONLY = new Set(
  // prettier-ignore
  [
    "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GR",
    "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO",
    "SE", "SI", "SK", "IS", "LI", "NO", "CH", "GB",
  ],
);

/** `country` is a two-letter code from the hosting platform, if it sends one. */
export function needsPaidTier(country: string | null): boolean {
  return country !== null && PAID_TIER_ONLY.has(country.toUpperCase());
}
