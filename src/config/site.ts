/** Product identity in one place, so a rename is a one-file change. */
export const site = {
  name: "Tokenwise",
  company: "Meterline",
  tagline: "See what your LLM bill should be",
  description:
    "Describe your LLM workload and get the cheaper models, caching and batch pricing that fit it, with every price linked to its source.",
} as const;

export const sectionIds = {
  meter: "token-meter",
  intake: "intake",
  levers: "savings",
  questions: "questions",
} as const;

export const primaryAction = {
  label: "Measure your tokens",
  href: `#${sectionIds.meter}`,
} as const;

export const navLinks = [
  { label: "How it works", href: `#${sectionIds.intake}` },
  { label: "Where savings come from", href: `#${sectionIds.levers}` },
  { label: "Questions", href: `#${sectionIds.questions}` },
] as const;
