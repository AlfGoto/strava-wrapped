import { describe, expect, it } from "vitest";
import {
  getLocalDateTime,
  offsetMinutesFromIso,
  seasonOf,
  weekStartDateKey,
  weekdayLabel,
} from "./local-time";
import { makeActivity } from "./test-fixtures";

describe("getLocalDateTime", () => {
  it("uses an ISO offset for local hour and weekday", () => {
    const local = getLocalDateTime(
      makeActivity("a", "2024-01-15T23:30:00+01:00", "running"),
    );
    expect(local.dateKey).toBe("2024-01-15");
    expect(local.hour).toBe(23);
    expect(local.isoWeekday).toBe(1);
    expect(weekdayLabel(local.isoWeekday)).toBe("Monday");
  });

  it("applies utcOffsetMinutes even when the ISO string is UTC", () => {
    const local = getLocalDateTime(
      makeActivity("a", "2024-01-15T23:30:00Z", "running", {
        utcOffsetMinutes: 120,
      }),
    );
    expect(local.dateKey).toBe("2024-01-16");
    expect(local.hour).toBe(1);
    expect(local.isoWeekday).toBe(2);
  });

  it("prefers utcOffsetMinutes over a conflicting ISO offset", () => {
    const local = getLocalDateTime(
      makeActivity("a", "2024-01-15T12:00:00+01:00", "running", {
        utcOffsetMinutes: 0,
      }),
    );
    expect(local.hour).toBe(11);
    expect(local.dateKey).toBe("2024-01-15");
  });

  it("resolves an IANA timezone", () => {
    const local = getLocalDateTime(
      makeActivity("a", "2024-07-01T16:00:00Z", "cycling", {
        timezone: "America/New_York",
      }),
    );
    expect(local.dateKey).toBe("2024-07-01");
    expect(local.hour).toBe(12);
  });

  it("treats a naive ISO datetime as UTC", () => {
    const local = getLocalDateTime(
      makeActivity("a", "2024-03-10T08:15:00", "walking"),
    );
    expect(local.dateKey).toBe("2024-03-10");
    expect(local.hour).toBe(8);
    expect(local.minute).toBe(15);
  });

  it("throws on an invalid startDate instead of falling back to 1970", () => {
    expect(() =>
      getLocalDateTime(makeActivity("a", "not-a-date", "running")),
    ).toThrow(/Invalid startDate/);
  });
});

describe("calendar helpers", () => {
  it("reads ISO offsets including Z", () => {
    expect(offsetMinutesFromIso("2024-01-01T00:00:00Z")).toBe(0);
    expect(offsetMinutesFromIso("2024-01-01T00:00:00+01:00")).toBe(60);
    expect(offsetMinutesFromIso("2024-01-01T00:00:00-05:30")).toBe(-330);
    expect(offsetMinutesFromIso("2024-01-01T00:00:00")).toBeUndefined();
  });

  it("starts ISO weeks on Monday", () => {
    const sunday = getLocalDateTime(
      makeActivity("a", "2024-01-14T12:00:00Z", "running"),
    );
    expect(sunday.isoWeekday).toBe(7);
    expect(weekStartDateKey(sunday)).toBe("2024-01-08");
  });

  it("maps meteorological seasons", () => {
    expect(seasonOf(12)).toBe("winter");
    expect(seasonOf(3)).toBe("spring");
    expect(seasonOf(7)).toBe("summer");
    expect(seasonOf(10)).toBe("fall");
  });
});
