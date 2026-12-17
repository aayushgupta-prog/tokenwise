import { describe, expect, it } from "vitest";
import { formatCalendarDate } from "./date";

describe("formatCalendarDate", () => {
  it("writes the day, short month and year", () => {
    expect(formatCalendarDate("2026-12-16")).toBe("16 Dec 2026");
  });

  it("keeps the calendar day, whatever the time zone", () => {
    expect(formatCalendarDate("2026-01-01")).toBe("1 Jan 2026");
  });

  it("refuses something that is not a date", () => {
    expect(() => formatCalendarDate("soon")).toThrow(RangeError);
  });
});
