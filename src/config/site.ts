/** Product identity in one place, so a rename is a one-file change. */
export const site = {
  name: "Tokenwise",
  company: "Meterline",
  tagline: "See what your LLM bill should be",
  description:
    "Describe your LLM workload and get the cheaper models, caching and batch pricing that fit it, using prices from each provider's official page.",
} as const;

export const sectionIds = {
  meter: "token-meter",
  intake: "intake",
  report: "report",
  levers: "savings",
  trust: "method",
  questions: "questions",
} as const;

export const primaryAction = {
  label: "Estimate your bill",
  href: "/estimate",
} as const;

export const navLinks = [
  { label: "How it works", id: sectionIds.intake },
  { label: "The report", id: sectionIds.report },
  { label: "Savings", id: sectionIds.levers },
  { label: "Method", id: sectionIds.trust },
  { label: "Questions", id: sectionIds.questions },
] as const;
