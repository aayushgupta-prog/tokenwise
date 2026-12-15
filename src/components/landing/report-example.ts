/**
 * Made-up numbers for the report preview. They are not real prices and no
 * model is named. Totals are derived, so the preview always adds up.
 */
export type LeverName = "Cheaper model" | "Routing" | "Caching" | "Batch";

export interface ModelOption {
  name: string;
  monthlyCost: number;
  quality: string;
  tradeOff: string;
  picked?: boolean;
}

export interface ExampleLine {
  name: string;
  need: string;
  currentCost: number;
  change: string;
  reason: string;
  savings: Partial<Record<LeverName, number>>;
  options: ModelOption[];
}

export const exampleLines: ExampleLine[] = [
  {
    name: "Support bot",
    need: "Must stay frontier",
    currentCost: 6_200,
    change: "Route easy chats, cache the prompt",
    reason:
      "It must stay on a frontier model, and it is already on the cheapest one. Easy chats can go to a small model, and the long system prompt can be cached.",
    savings: { Routing: 1_310, Caching: 1_640 },
    options: [
      {
        name: "Current frontier model",
        monthlyCost: 6_200,
        quality: "Frontier",
        tradeOff: "No migration",
        picked: true,
      },
      {
        name: "Frontier model B",
        monthlyCost: 6_900,
        quality: "Frontier",
        tradeOff: "Costs more here",
      },
      {
        name: "Mid-tier model",
        monthlyCost: 2_100,
        quality: "Strong",
        tradeOff: "Below your bar",
      },
    ],
  },
  {
    name: "Ticket tagging",
    need: "Cheapest that works",
    currentCost: 3_400,
    change: "Move to a small model, run as a batch",
    reason:
      "Tagging does not need a frontier model. The job runs overnight, so every request can wait for the batch price.",
    savings: { "Cheaper model": 2_480, Batch: 460 },
    options: [
      {
        name: "Small model",
        monthlyCost: 920,
        quality: "Good for tagging",
        tradeOff: "Test rare labels",
        picked: true,
      },
      {
        name: "Mid-tier model",
        monthlyCost: 1_700,
        quality: "Strong",
        tradeOff: "Costs more, small gain",
      },
      {
        name: "Current frontier model",
        monthlyCost: 3_400,
        quality: "Frontier",
        tradeOff: "More than tagging needs",
      },
    ],
  },
  {
    name: "Code review agent",
    need: "Good enough is fine",
    currentCost: 1_800,
    change: "Keep as it is",
    reason:
      "This is already the cheapest model that clears the bar, and the prompts change every time. There is nothing to save here.",
    savings: {},
    options: [
      {
        name: "Current mid-tier model",
        monthlyCost: 1_800,
        quality: "Strong",
        tradeOff: "No migration",
        picked: true,
      },
      {
        name: "Small model",
        monthlyCost: 600,
        quality: "Basic",
        tradeOff: "Below your bar",
      },
      {
        name: "Frontier model",
        monthlyCost: 4_900,
        quality: "Frontier",
        tradeOff: "More than you asked for",
      },
    ],
  },
];

export const leverOrder: LeverName[] = [
  "Cheaper model",
  "Routing",
  "Caching",
  "Batch",
];

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function lineSavings(line: ExampleLine): number {
  return sum(Object.values(line.savings));
}

export interface WaterfallStep {
  label: string;
  kind: "total" | "saving";
  /** Where the bar starts and how long it is, in dollars. */
  start: number;
  amount: number;
}

export function summarise(lines: ExampleLine[]) {
  const current = sum(lines.map((line) => line.currentCost));
  const steps: WaterfallStep[] = [
    { label: "Today", kind: "total", start: 0, amount: current },
  ];

  let remaining = current;
  for (const lever of leverOrder) {
    const amount = sum(lines.map((line) => line.savings[lever] ?? 0));
    remaining -= amount;
    steps.push({ label: lever, kind: "saving", start: remaining, amount });
  }
  steps.push({
    label: "Optimised",
    kind: "total",
    start: 0,
    amount: remaining,
  });

  return {
    current,
    optimised: remaining,
    annualSavings: (current - remaining) * 12,
    steps,
  };
}
