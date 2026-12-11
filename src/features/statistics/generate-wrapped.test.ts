import { describe, expect, it } from "vitest";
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
    expect(summary.yearly.years[0]?.year).toBe(2019);
    expect(summary.yearly.years[summary.yearly.years.length - 1]?.year).toBe(2024);
    expect(summary.yearly.biggestYear?.year).toBe(2024);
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
  });

  it("picks a duplicate id independently of input order", () => {
    const sparse = makeActivity("dup", "2024-01-02T08:00:00Z", "running", {
      distanceMeters: 1000,
    });
    const rich = makeActivity("dup", "2024-01-01T08:00:00Z", "cycling", {
      distanceMeters: 20000,
      movingTimeSeconds: 3600,
      elevationGainMeters: 400,
      averageSpeedMps: 5.5,
      calories: 800,
    });
    const sparseFirst = generateWrapped({ activities: [sparse, rich] });
    const richFirst = generateWrapped({ activities: [rich, sparse] });
    expect(sparseFirst).toEqual(richFirst);
    expect(sparseFirst.totals.activityCount).toBe(1);
    expect(sparseFirst.totals.distanceMeters).toBe(20000);
    expect(sparseFirst.sports[0].sportType).toBe("cycling");
  });

  it("picks gpsTrack duplicates independently of input order", () => {
    const trackA = makeActivity("dup", "2024-01-01T08:00:00Z", "running", {
      gpsTrack: [{ lat: 45.1, lon: 6.1 }],
    });
    const trackB = makeActivity("dup", "2024-01-01T08:00:00Z", "running", {
      gpsTrack: [{ lat: 45.9, lon: 6.9 }],
    });
    expect(generateWrapped({ activities: [trackA, trackB] })).toEqual(
      generateWrapped({ activities: [trackB, trackA] }),
    );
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
    expect(summary.geography).toBeUndefined();
  });

  it("attaches geography only when a gps trace exists", () => {
    const summary = generateWrapped({
      activities: [
        makeActivity("run", "2024-05-06T12:00:00Z", "running", {
          gpsTrack: [
            { lat: 48.85, lon: 2.35 },
            { lat: 48.86, lon: 2.36 },
          ],
        }),
      ],
    });
    expect(summary.geography?.home.activityCount).toBe(1);
    expect(summary.geography?.signatureRoute).toBeUndefined();
    expect(summary.geography?.favoritePlace.passCount).toBe(1);
    expect(summary.geography?.regionCount).toBe(1);
  });

  it("attaches gear and social only when there is something to show", () => {
    const withBoth = generateWrapped({
      activities: [
        makeActivity("run", "2024-05-06T12:00:00Z", "running", {
          gearName: "Daily",
          distanceMeters: 5000,
          mentions: [{ athleteId: "1", name: "Alex" }],
        }),
      ],
      gearTypes: { Daily: "shoe" },
      community: { kudosGiven: 4, likesGiven: 1, commentsWritten: 2 },
    });
    expect(withBoth.gear?.ranking[0]).toMatchObject({ name: "Daily", kind: "shoe" });
    expect(withBoth.social?.crew[0]?.name).toBe("Alex");
    expect(withBoth.social?.kudosGiven).toBe(4);

    const empty = generateWrapped({
      activities: [makeActivity("ghost", "2024-05-06T12:00:00Z", "other")],
      community: { kudosGiven: 0, likesGiven: 0, commentsWritten: 0 },
      gearTypes: {},
    });
    expect(empty.gear).toBeUndefined();
    expect(empty.social).toBeUndefined();
  });

  it("returns a stable empty summary", () => {
    const summary = generateWrapped({ activities: [] });
    expect(summary.totals.activityCount).toBe(0);
    expect(summary.sports).toEqual([]);
    expect(summary.yearly).toEqual({ years: [] });
    expect(summary.insights).toEqual([]);
    expect(summary.comparisons.peakEquivalents).toEqual([]);
    expect(summary.geography).toBeUndefined();
    expect(generateWrapped({ activities: [] })).toEqual(summary);
  });
});
