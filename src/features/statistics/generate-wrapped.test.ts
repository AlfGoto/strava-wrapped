import { describe, expect, it } from "vitest";
import { wrappedSummarySchema } from "@/lib/schemas/wrapped";
import { generateWrapped } from "./generate-wrapped";
import { makeActivity } from "./test-fixtures";

describe("generateWrapped", () => {
  it("covers all-time history with no year filter", () => {
    const summary = generateWrapped({
      activities: [
        makeActivity("old", "2019-04-01T08:00:00Z", "running", {
          distanceMeters: 5000,
        }),
        makeActivity("new", "2024-11-01T08:00:00Z", "running", {
          distanceMeters: 8000,
        }),
      ],
    });
    expect(summary.totals.activityCount).toBe(2);
    expect(summary.totals.firstLocalDateKey).toBe("2019-04-01");
    expect(summary.totals.lastLocalDateKey).toBe("2024-11-01");
    expect(summary.totals.distanceMeters).toBe(13000);
  });

  it("is strictly deterministic across input order", () => {
    const activities = [
      makeActivity("b", "2024-02-02T08:00:00Z", "cycling", {
        distanceMeters: 20000,
        elevationGainMeters: 400,
      }),
      makeActivity("a", "2024-02-01T08:00:00Z", "running", {
        distanceMeters: 10000,
        elevationGainMeters: 100,
      }),
      makeActivity("c", "2024-02-03T18:00:00Z", "hiking", {
        distanceMeters: 15000,
        elevationGainMeters: 700,
      }),
    ];
    const first = generateWrapped({ activities });
    const second = generateWrapped({ activities: [...activities].reverse() });
    expect(first).toEqual(second);
    expect(wrappedSummarySchema.parse(first)).toEqual(first);
  });

  it("keeps the first duplicate id", () => {
    const summary = generateWrapped({
      activities: [
        makeActivity("dup", "2024-01-01T08:00:00Z", "running", {
          distanceMeters: 1000,
        }),
        makeActivity("dup", "2024-01-02T08:00:00Z", "cycling", {
          distanceMeters: 99999,
        }),
      ],
    });
    expect(summary.totals.activityCount).toBe(1);
    expect(summary.totals.distanceMeters).toBe(1000);
    expect(summary.sports[0].sportType).toBe("running");
  });

  it("handles a single activity", () => {
    const summary = generateWrapped({
      activities: [
        makeActivity("only", "2024-05-06T06:00:00+02:00", "walking", {
          distanceMeters: 0,
          utcOffsetMinutes: 120,
        }),
      ],
    });
    expect(summary.totals.activityCount).toBe(1);
    expect(summary.totals.distanceMeters).toBe(0);
    expect(summary.calendar.longestStreakDays).toBe(1);
    expect(summary.calendar.favoriteHour?.hour).toBe(6);
  });

  it("does not invent zeros for missing fields", () => {
    const summary = generateWrapped({
      activities: [makeActivity("ghost", "2024-05-06T12:00:00Z", "other")],
    });
    expect(summary.totals.distanceMeters).toBeUndefined();
    expect(summary.totals.movingTimeSeconds).toBeUndefined();
    expect(summary.totals.elevationGainMeters).toBeUndefined();
    expect(summary.comparisons.totalElevationGainMeters).toBeUndefined();
    expect(summary.records.longestDuration).toBeUndefined();
    expect(summary.records.biggestElevationGain).toBeUndefined();
  });

  it("returns a stable empty summary", () => {
    const summary = generateWrapped({ activities: [] });
    expect(summary.totals.activityCount).toBe(0);
    expect(summary.sports).toEqual([]);
    expect(summary.insights).toEqual([]);
    expect(summary.comparisons.peakEquivalents).toEqual([]);
    expect(generateWrapped({ activities: [] })).toEqual(summary);
  });
});
