import { describe, expect, it } from "vitest";
import { needsPaidTier } from "./region";

describe("needsPaidTier", () => {
  it.each(["DE", "FR", "IS", "LI", "NO", "CH", "GB", "gb"])(
    "holds back the free tier in %s",
    (country) => expect(needsPaidTier(country)).toBe(true),
  );

  it.each(["IN", "US", "", null])("allows %s", (country) =>
    expect(needsPaidTier(country)).toBe(false),
  );
});
