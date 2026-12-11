import { describe, expect, it } from "vitest";
import { parseStravaDate } from "./dates";

describe("parseStravaDate", () => {
  it("parses every French month, with or without a trailing dot", () => {
    const months = [
      "janv.",
      "févr.",
      "mars",
      "avr.",
      "mai",
      "juin",
      "juil.",
      "août",
      "sept.",
      "oct.",
      "nov.",
      "déc.",
    ];
    months.forEach((month, index) => {
      const parsed = parseStravaDate(`8 ${month} 2026, 11:12:42`);
      const monthNumber = String(index + 1).padStart(2, "0");
      expect(parsed).toBe(`2026-${monthNumber}-08T11:12:42Z`);
    });
  });

  it("parses English AM/PM times as UTC", () => {
    expect(parseStravaDate("Oct 12, 2023, 6:45:12 AM")).toBe("2023-10-12T06:45:12Z");
    expect(parseStravaDate("Oct 12, 2023, 6:45:12 PM")).toBe("2023-10-12T18:45:12Z");
    expect(parseStravaDate("Dec 8, 2026, 12:00:00 AM")).toBe("2026-12-08T00:00:00Z");
    expect(parseStravaDate("Dec 8, 2026, 12:00:00 PM")).toBe("2026-12-08T12:00:00Z");
  });

  it("parses ISO dates with Z, without a zone, and date-only", () => {
    expect(parseStravaDate("2023-10-12T06:45:12Z")).toBe("2023-10-12T06:45:12Z");
    expect(parseStravaDate("2023-10-12T06:45:12")).toBe("2023-10-12T06:45:12Z");
    expect(parseStravaDate("2024-01-15")).toBe("2024-01-15");
  });

  it("rejects an impossible calendar day", () => {
    expect(parseStravaDate("32 déc. 2026, 11:12:42")).toBeUndefined();
  });
});
