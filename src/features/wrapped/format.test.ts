import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatCoveredPeriod,
  formatDateKey,
  formatClockHour,
  formatDistanceKm,
  formatElevationM,
  formatMonthYear,
  formatMovingTime,
  formatSpeedKmh,
  formatTimes,
  formatOptionalCount,
  formatSportLabel,
  formatWeekOf,
  monthName,
  pluralize,
  weekdayShort,
} from "./format";

describe("wrapped format helpers", () => {
  it("formats counts", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(1284.4)).toBe("1,284");
    expect(formatOptionalCount(undefined)).toBe("—");
    expect(formatOptionalCount(12)).toBe("12");
  });

  it("formats distance in kilometres", () => {
    expect(formatDistanceKm(1500)).toBe("1.5 km");
  });

  it("pluralizes English labels", () => {
    expect(pluralize(1, "activity", "activities")).toBe("1 activity");
    expect(pluralize(2, "activity", "activities")).toBe("2 activities");
    expect(pluralize(1, "day")).toBe("1 day");
    expect(pluralize(0, "day")).toBe("0 days");
  });

  it("formats moving time", () => {
    expect(formatMovingTime(45)).toBe("1 min");
    expect(formatMovingTime(3600)).toBe("1 h");
    expect(formatMovingTime(5400)).toBe("1 h 30 min");
  });

  it("formats elevation", () => {
    expect(formatElevationM(1234.2)).toBe("1,234 m");
  });

  it("formats speed, peak equivalents, and clock hours", () => {
    expect(formatSpeedKmh(5)).toBe("18.0 km/h");
    expect(formatTimes(2.5)).toBe("2.5×");
    expect(formatClockHour(0)).toBe("12 AM");
    expect(formatClockHour(7)).toBe("7 AM");
    expect(formatClockHour(12)).toBe("12 PM");
    expect(formatClockHour(18)).toBe("6 PM");
  });

  it("formats dates and months in English", () => {
    expect(monthName(6)).toBe("June");
    expect(monthName(0)).toBe("");
    expect(formatMonthYear(2023, 6)).toBe("June 2023");
    expect(formatDateKey("2021-04-09")).toBe("Apr 9, 2021");
    expect(formatDateKey("not-a-date")).toBe("not-a-date");
    expect(formatCoveredPeriod(undefined, "2021-01-01")).toBe("—");
    expect(formatCoveredPeriod("2021-04-09", "2021-04-09")).toBe("Apr 9, 2021");
    expect(formatCoveredPeriod("2021-04-09", "2025-09-30")).toBe(
      "Apr 9, 2021 – Sep 30, 2025",
    );
    expect(formatWeekOf("2024-04-01")).toBe("Week of Apr 1, 2024");
    expect(weekdayShort("Thursday")).toBe("Thu");
    expect(formatSportLabel("running")).toBe("Running");
    expect(formatSportLabel("")).toBe("");
  });
});
