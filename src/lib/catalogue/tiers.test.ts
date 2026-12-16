import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS, TASKS, TIER_RULES, rateModel, tierFor } from ".";

const document = readFileSync("MODEL_TIERS.md", "utf8");

/** Cells of the table row for a model, inside the section for a task. */
function documentedRow(task: string, name: string): string[] | undefined {
  const section = document.split(`## ${task}\n`)[1]?.split("\n## ")[0];
  return section
    ?.split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .find((cells) => cells[1] === name);
}

describe("quality tiers", () => {
  it("places a model by its score against the task's cut-offs", () => {
    const { cutoffs } = TIER_RULES.chat;
    expect(rateModel(cutoffs.frontier, cutoffs)).toBe("frontier");
    expect(rateModel(cutoffs.strong, cutoffs)).toBe("strong");
    expect(rateModel(cutoffs.strong - 1, cutoffs)).toBe("basic");
    expect(rateModel(cutoffs.basic - 1, cutoffs)).toBeNull();
  });

  it("gives no tier to a model without evidence for the task", () => {
    expect(tierFor("mistral-small-4", "chat")).toBeNull();
  });

  it("lets a model hold different tiers for different tasks", () => {
    expect(tierFor("gemini-3.5-flash-lite", "chat")).toBe("strong");
    expect(tierFor("gemini-3.5-flash-lite", "agentic")).toBeNull();
  });

  it("keeps gpt-oss out of summarisation because of its error rate", () => {
    expect(tierFor("groq/gpt-oss-120b", "chat")).toBe("basic");
    expect(tierFor("groq/gpt-oss-120b", "summarisation")).toBeNull();
  });

  const ratings = TASKS.flatMap((task) =>
    MODELS.filter((model) => model.role !== "legacy").flatMap((model) => {
      const tier = tierFor(model.id, task.id);
      return tier ? [{ task, model, tier }] : [];
    }),
  );

  it.each(ratings)(
    "documents $model.id as $tier for $task.id",
    ({ task, model, tier }) => {
      const row = documentedRow(task.name, model.name);
      const score = TIER_RULES[task.id].scoreOf(model.id);
      expect(row?.[2]?.toLowerCase()).toBe(tier);
      expect(row?.[3]).toBe(String(score));
    },
  );

  it.each(TASKS)("has a model in every tier for $id", (task) => {
    const tiers = ratings.filter((r) => r.task === task).map((r) => r.tier);
    expect(new Set(tiers)).toEqual(new Set(["frontier", "strong", "basic"]));
  });
});
