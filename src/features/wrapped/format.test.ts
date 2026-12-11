import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatCoveredPeriod,
  formatDateKey,
  formatDistanceKm,
  formatElevationM,
  formatMonthYear,
  formatMovingTime,
  formatOptionalCount,
  formatOptionalDistanceKm,
  formatOptionalElevationM,
  formatOptionalMovingTime,
  formatSportLabel,
  formatWeekOf,
  monthName,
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
    expect(formatOptionalDistanceKm(undefined)).toBe("—");
    expect(formatOptionalDistanceKm(10000)).toBe("10.0 km");
  });

  it("formats moving time", () => {
    expect(formatMovingTime(45)).toBe("1 min");
    expect(formatMovingTime(3600)).toBe("1 h");
    expect(formatMovingTime(5400)).toBe("1 h 30 min");
    expect(formatOptionalMovingTime(undefined)).toBe("—");
  });

  it("formats elevation", () => {
    expect(formatElevationM(1234.2)).toBe("1,234 m");
    expect(formatOptionalElevationM(undefined)).toBe("—");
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
