export type TaskId =
  "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";

export type Tier = "frontier" | "strong" | "basic";

export const TASKS: readonly { id: TaskId; name: string }[] = [
  { id: "chat", name: "Chat" },
  { id: "classification", name: "Classification and extraction" },
  { id: "summarisation", name: "Summarisation" },
  { id: "code", name: "Code generation" },
  { id: "rag", name: "RAG and Q&A" },
  { id: "agentic", name: "Agentic and multi-step" },
];

/** Public scores for one model. A missing score means no public result was found. */
interface Evidence {
  /** Arena Text, overall. */
  arenaText?: number;
  /** Arena Text, instruction-following prompts only. */
  arenaInstructions?: number;
  /** Arena WebDev, overall. */
  arenaCode?: number;
  /** AA-Omniscience v1.1, from -100 to 100. Wrong answers lose points. */
  omniscience?: number;
  /** AutomationBench-AA, percent of task objectives completed. */
  automation?: number;
}

/** Sources, dates and reasoning settings are in MODEL_TIERS.md. */
const EVIDENCE: Record<string, Evidence> = {
  "gpt-6.3-astra": {
    arenaText: 1546,
    arenaInstructions: 1539,
    arenaCode: 1949,
    omniscience: 40.6,
    automation: 72.3,
  },
  "gpt-6.2-sol": {
    arenaText: 1415,
    arenaInstructions: 1424,
    arenaCode: 1755,
    omniscience: 34.2,
    automation: 70.3,
  },
  "gpt-6.1-terra": {
    arenaText: 1424,
    arenaInstructions: 1436,
    arenaCode: 1692,
    omniscience: 26.6,
    automation: 57.8,
  },
  "gpt-6-luna": {
    arenaText: 1389,
    arenaInstructions: 1401,
    arenaCode: 1580,
    omniscience: -13.6,
    automation: 40.5,
  },
  "claude-fable-5-2": {
    arenaText: 1481,
    arenaInstructions: 1488,
    arenaCode: 1817,
    omniscience: 64,
    automation: 71.4,
  },
  "claude-opus-5-5": {
    arenaText: 1511,
    arenaInstructions: 1529,
    arenaCode: 1818,
    omniscience: 39.8,
    automation: 61.2,
  },
  "claude-sonnet-5-5": {
    arenaText: 1469,
    arenaInstructions: 1483,
    arenaCode: 1771,
    omniscience: 18.7,
    automation: 59.4,
  },
  "claude-haiku-5-5": {
    arenaText: 1399,
    arenaInstructions: 1408,
    arenaCode: 1595,
    omniscience: 4.2,
    automation: 28.6,
  },
  "gemini-4-carbon": {
    arenaText: 1538,
    arenaInstructions: 1547,
    arenaCode: 1758,
    omniscience: 46.8,
    automation: 77.6,
  },
  "gemini-4-neon": {
    arenaText: 1521,
    arenaInstructions: 1530,
    arenaCode: 1758,
    omniscience: 53.8,
    automation: 79.2,
  },
  "gemini-4-hydrogen": {
    arenaText: 1507,
    arenaInstructions: 1514,
    arenaCode: 1701,
    omniscience: 43.7,
    automation: 74.4,
  },
  "gemini-3.5-flash-lite": {
    arenaText: 1435,
    arenaInstructions: 1420,
    arenaCode: 1435,
    omniscience: 6.9,
    automation: 25,
  },
  "mistral-large-4": {
    arenaText: 1416,
    arenaInstructions: 1418,
    arenaCode: 1572,
    omniscience: 3.3,
    automation: 52.8,
  },
  "mistral-small-4": { omniscience: -31, automation: 1 },
  "ministral-3-3b": { automation: 0.7 },
  "deepseek-v4-pro": {
    arenaText: 1445,
    arenaInstructions: 1448,
    arenaCode: 1582,
    omniscience: -6.5,
    automation: 46.2,
  },
  "deepseek-flash": { arenaCode: 1710, omniscience: -0.5, automation: 73.4 },
  "groq/gpt-oss-120b": {
    arenaText: 1365,
    arenaInstructions: 1318,
    omniscience: -46.4,
    automation: 0.2,
  },
  "groq/gpt-oss-20b": {
    arenaText: 1288,
    arenaInstructions: 1236,
    automation: 0.2,
  },
  "together/kimi-k3.1-pro": {
    arenaText: 1460,
    arenaInstructions: 1471,
    arenaCode: 1683,
    omniscience: 29.9,
    automation: 73.3,
  },
  "together/glm-5.3": {
    arenaText: 1475,
    arenaInstructions: 1481,
    arenaCode: 1622,
  },
  "together/glm-5.3-flash": {
    arenaText: 1470,
    arenaInstructions: 1478,
    arenaCode: 1613,
    omniscience: 0.7,
    automation: 60.4,
  },
  "gpt-5.5": { arenaText: 1471, arenaInstructions: 1478 },
  "gpt-5.4-mini": { arenaText: 1412, arenaInstructions: 1406, arenaCode: 1398 },
  "gpt-4.1": { arenaText: 1383, arenaInstructions: 1367 },
  "gpt-4o": { arenaText: 1283, arenaInstructions: 1266 },
  "gpt-4o-mini": { arenaText: 1286, arenaInstructions: 1258 },
  "claude-opus-4-6": {
    arenaText: 1497,
    arenaInstructions: 1510,
    arenaCode: 1537,
  },
  "claude-sonnet-4-6": {
    arenaText: 1458,
    arenaInstructions: 1476,
    arenaCode: 1522,
  },
  "claude-haiku-4-5": {
    arenaText: 1396,
    arenaInstructions: 1414,
    arenaCode: 1330,
  },
  "gemini-3.1-pro-preview": {
    arenaText: 1480,
    arenaInstructions: 1465,
    arenaCode: 1447,
  },
  "gemini-3.1-flash-lite": {
    arenaText: 1416,
    arenaInstructions: 1378,
    arenaCode: 1256,
  },
};

/** Lowest score that earns each tier. */
export type Cutoffs = Record<Tier, number>;

interface TierRule {
  cutoffs: Cutoffs;
  scoreOf: (modelId: string) => number | undefined;
  /** Models kept out by judgement, for a reason given in MODEL_TIERS.md. */
  excluded: readonly string[];
}

function rule(
  metric: keyof Evidence,
  cutoffs: Cutoffs,
  excluded: readonly string[] = [],
): TierRule {
  return { cutoffs, scoreOf: (id) => EVIDENCE[id]?.[metric], excluded };
}

export const TIER_RULES: Record<TaskId, TierRule> = {
  chat: rule("arenaText", { frontier: 1480, strong: 1410, basic: 1280 }),
  classification: rule("arenaInstructions", {
    frontier: 1480,
    strong: 1415,
    basic: 1230,
  }),
  summarisation: rule(
    "arenaText",
    { frontier: 1480, strong: 1410, basic: 1280 },
    ["groq/gpt-oss-120b", "groq/gpt-oss-20b"],
  ),
  code: rule("arenaCode", { frontier: 1730, strong: 1605, basic: 1500 }),
  rag: rule("omniscience", { frontier: 38, strong: 15, basic: -20 }),
  agentic: rule("automation", { frontier: 65, strong: 50, basic: 35 }),
};

export function rateModel(score: number, cutoffs: Cutoffs): Tier | null {
  if (score >= cutoffs.frontier) return "frontier";
  if (score >= cutoffs.strong) return "strong";
  if (score >= cutoffs.basic) return "basic";
  return null;
}

/** Null means "do not recommend": no public evidence, or not good enough. */
export function tierFor(modelId: string, task: TaskId): Tier | null {
  const { cutoffs, scoreOf, excluded } = TIER_RULES[task];
  const score = scoreOf(modelId);
  if (score === undefined || excluded.includes(modelId)) return null;
  return rateModel(score, cutoffs);
}
