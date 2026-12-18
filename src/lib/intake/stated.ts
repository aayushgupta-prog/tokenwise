import type { FieldName } from "@/lib/workload/draft";
import type { IntakeLine } from "./validate";

const MULTIPLIERS: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  lakh: 1e5,
  lakhs: 1e5,
  m: 1e6,
  mn: 1e6,
  million: 1e6,
  crore: 1e7,
  crores: 1e7,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
};
const NUMBER = new RegExp(
  `(\\d[\\d,]*(?:\\.\\d+)?)(?:\\s*(${Object.keys(MULTIPLIERS).join("|")})\\b)?`,
  "gi",
);

/** One of these is several API calls, so its count is not a request count. */
const CONVERSATIONS =
  /^\s*(?:[a-z-]+\s+){0,2}(?:chats?|conversations?|sessions?)\b/i;

const TOKENS = new Set<FieldName>(["inputTokens", "outputTokens"]);
const PERCENTS = new Set<FieldName>([
  "repeatedInputPercent",
  "deferrablePercent",
]);

/**
 * Keeps a number marked as stated only if it is really in the visitor's text.
 * The model sometimes misreads a number, or works one out, and still says it
 * was given. Dropping the mark shows the value as "Our guess", so the visitor
 * checks it. 0 and 100 percent stay, because people say those in words.
 */
export function confirmStated(
  lines: readonly IntakeLine[],
  description: string,
): IntakeLine[] {
  const written = numbersIn(description);
  const requests = numbersIn(description, CONVERSATIONS);
  return lines.map((line) => ({
    ...line,
    stated: line.stated.filter((field) => {
      const value = Number(line[field as keyof IntakeLine]);
      if (field === "requestsPerMonth") return requests.has(value);
      if (TOKENS.has(field)) return written.has(value);
      if (PERCENTS.has(field))
        return value === 0 || value === 100 || written.has(value);
      return true;
    }),
  }));
}

/** Every number in the text, leaving out those followed by `except`. */
function numbersIn(text: string, except?: RegExp): Set<number> {
  return new Set(
    [...text.matchAll(NUMBER)]
      .filter(
        (match) => !except?.test(text.slice(match.index + match[0].length)),
      )
      .map(([, digits, unit]) =>
        Math.round(
          Number(digits.replaceAll(",", "")) *
            (unit ? MULTIPLIERS[unit.toLowerCase()] : 1),
        ),
      ),
  );
}
