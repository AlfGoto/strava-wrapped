import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeCalendar } from "./rhythm";

function timedFrom(
  rows: Parameters<typeof makeActivity>[] ,
) {
  return rows.map((args) => {
    const activity = makeActivity(...args);
    return { activity, local: getLocalDateTime(activity) };
  });
}

describe("computeCalendar", () => {
  it("is empty-safe", () => {
    const calendar = computeCalendar([]);
    expect(calendar.longestStreakDays).toBe(0);
    expect(calendar.mostActiveMonth).toBeUndefined();
    expect(calendar.favoriteSeason).toBeUndefined();
    expect(calendar.monthlyDistribution).toEqual([]);
  });

  it("uses local dates for weekday, hour, and early-bird profile", () => {
    const calendar = computeCalendar(
      timedFrom([
        ["a", "2024-01-15T07:00:00+01:00", "running"],
        ["b", "2024-01-16T07:30:00+01:00", "running"],
        ["c", "2024-01-22T07:00:00+01:00", "running"],
      ]),
    );
    expect(calendar.favoriteWeekday?.label).toBe("Monday");
    expect(calendar.favoriteHour?.hour).toBe(7);
    expect(calendar.timeOfDayProfile).toBe("early-bird");
  });

  it("counts a streak across a year boundary", () => {
    const calendar = computeCalendar(
      timedFrom([
        ["a", "2023-12-31T18:00:00Z", "running"],
        ["b", "2024-01-01T08:00:00Z", "running"],
        ["c", "2024-01-02T08:00:00Z", "running"],
      ]),
    );
    expect(calendar.longestStreakDays).toBe(3);
    expect(calendar.monthlyDistribution).toEqual([
      { year: 2023, month: 12, activityCount: 1 },
      { year: 2024, month: 1, activityCount: 2 },
    ]);
  });

  it("does not count the same local day twice in a streak", () => {
    const calendar = computeCalendar(
      timedFrom([
        ["a", "2024-03-01T08:00:00Z", "running"],
        ["b", "2024-03-01T20:00:00Z", "cycling"],
        ["c", "2024-03-02T08:00:00Z", "running"],
      ]),
    );
    expect(calendar.longestStreakDays).toBe(2);
  });

  it("picks the earlier week and month on a tie", () => {
    const calendar = computeCalendar(
      timedFrom([
        ["a", "2024-04-01T08:00:00Z", "running"],
        ["b", "2024-05-06T08:00:00Z", "running"],
      ]),
    );
    expect(calendar.mostActiveMonth).toEqual({
      year: 2024,
      month: 4,
      activityCount: 1,
    });
    expect(calendar.mostActiveWeek?.weekStartDate).toBe("2024-04-01");
  });

  it("labels evening vs mixed time-of-day profiles", () => {
    const evening = computeCalendar(
      timedFrom([
        ["a", "2024-06-03T18:00:00Z", "running"],
        ["b", "2024-06-04T19:00:00Z", "running"],
      ]),
    );
    expect(evening.timeOfDayProfile).toBe("evening");

    const mixed = computeCalendar(
      timedFrom([
        ["a", "2024-06-03T07:00:00Z", "running"],
        ["b", "2024-06-03T18:00:00Z", "running"],
      ]),
    );
    expect(mixed.timeOfDayProfile).toBe("mixed");
  });

  it("fills seasonal buckets in a stable order", () => {
    const calendar = computeCalendar(
      timedFrom([["a", "2024-07-01T08:00:00Z", "hiking"]]),
    );
    expect(calendar.seasonalDistribution.map((row) => row.season)).toEqual([
      "winter",
      "spring",
      "summer",
      "fall",
    ]);
    expect(calendar.seasonalDistribution[2].activityCount).toBe(1);
    expect(calendar.favoriteSeason?.season).toBe("summer");
  });
});
