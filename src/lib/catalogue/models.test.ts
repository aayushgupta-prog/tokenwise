import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS, PROVIDERS, findModel, type Rates } from ".";

const document = readFileSync("PRICING_SOURCES.md", "utf8");

const cards = MODELS.flatMap((model) =>
  [
    model.standard,
    model.batch,
    model.longContext?.standard,
    model.longContext?.batch,
  ]
    .filter((card): card is Rates => card != null)
    .map((card) => ({ id: model.id, card })),
);

describe("model catalogue", () => {
  it("knows which providers cache repeated prefixes without being asked", () => {
    const automatic = Object.entries(PROVIDERS)
      .filter(([, provider]) => provider.cachesAutomatically)
      .map(([id]) => id)
      .sort();
    expect(automatic).toEqual([
      "deepseek",
      "google",
      "groq",
      "openai",
      "together",
    ]);
  });

  it("covers at least six providers", () => {
    expect(Object.keys(PROVIDERS).length).toBeGreaterThanOrEqual(6);
  });

  it.each(["openai", "anthropic", "google", "mistral", "together"] as const)(
    "has a flagship, mid-tier and small model from %s",
    (provider) => {
      const roles = MODELS.filter((m) => m.provider === provider).map(
        (m) => m.role,
      );
      expect(roles).toEqual(
        expect.arrayContaining(["flagship", "mid", "small"]),
      );
    },
  );

  it("gives every model a unique id", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
  });

  it.each(cards)("has a sane rate card for $id", ({ card }) => {
    expect(card.input).toBeGreaterThan(0);
    expect(card.output).toBeGreaterThanOrEqual(card.input);
    if (card.cacheRead !== null) {
      expect(card.cacheRead).toBeLessThanOrEqual(card.input);
    }
  });

  it.each(MODELS)("lists $id in PRICING_SOURCES.md with its source", (m) => {
    const section = document.split(`## ${PROVIDERS[m.provider].name}\n`)[1];
    const line = section
      ?.split("\n")
      .find((text) => text.startsWith(`- ${m.name}:`));
    expect(line).toContain(m.publishedPrice);
    expect(line).toContain(PROVIDERS[m.provider].pricingUrl);
    expect(line).toMatch(/checked \d{4}-\d{2}-\d{2}$/);
  });

  it("names the id when a model does not exist", () => {
    expect(() => findModel("gpt-0")).toThrow(/gpt-0/);
  });
});
