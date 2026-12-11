import { describe, expect, it } from "vitest";
import { makeActivity } from "@/features/statistics/test-fixtures";
import { computeGeographySummary } from "./index";

function loopTrack(shift = 0) {
  return [
    { lat: 48.83, lon: 2.43 },
    { lat: 48.836, lon: 2.45 },
    { lat: 48.842, lon: 2.44 },
    { lat: 48.838, lon: 2.425 },
    { lat: 48.83, lon: 2.43 },
  ].map((point) => ({
    lat: point.lat + shift,
    lon: point.lon + shift * 0.5,
  }));
}

function lineTrack(lat: number, lon: number) {
  return [
    { lat, lon },
    { lat: lat + 0.01, lon: lon + 0.004 },
  ];
}

describe("computeGeographySummary", () => {
  it("returns undefined when no activity has a gps trace", () => {
    expect(
      computeGeographySummary([
        makeActivity("ghost", "2024-05-06T12:00:00Z", "running"),
        makeActivity("dot", "2024-05-07T12:00:00Z", "running", {
          gpsTrack: [{ lat: 48.85, lon: 2.35 }],
        }),
      ]),
    ).toBeUndefined();
  });

  it("clusters Paris as home, away regions, farthest city, and a repeated loop", () => {
    const summary = computeGeographySummary([
      makeActivity("paris-a", "2024-05-01T08:00:00Z", "running", {
        gpsTrack: loopTrack(),
        distanceMeters: 5000,
      }),
      makeActivity("paris-b", "2024-05-02T08:00:00Z", "running", {
        gpsTrack: loopTrack(0.0002),
        distanceMeters: 6100,
      }),
      makeActivity("paris-c", "2024-05-03T08:00:00Z", "running", {
        gpsTrack: loopTrack(-0.0002),
        distanceMeters: 5600,
      }),
      makeActivity("paris-d", "2024-05-04T08:00:00Z", "running", {
        gpsTrack: loopTrack(0.0001),
        distanceMeters: 5400,
      }),
      makeActivity("cham-a", "2024-06-01T08:00:00Z", "hiking", {
        gpsTrack: lineTrack(45.92, 6.87),
      }),
      makeActivity("cham-b", "2024-06-02T08:00:00Z", "hiking", {
        gpsTrack: lineTrack(45.91, 6.89),
      }),
      makeActivity("bcn-a", "2024-07-01T08:00:00Z", "running", {
        gpsTrack: lineTrack(41.39, 2.17),
      }),
    ]);
    expect(summary).toBeDefined();
    if (summary === undefined) {
      return;
    }
    expect(summary.regionCount).toBe(3);
    expect(summary.home.activityCount).toBe(4);
    expect(summary.home.center.lat).toBeGreaterThan(48);
    expect(summary.home.center.lat).toBeLessThan(49);
    expect(summary.regions.map((region) => region.activityCount)).toEqual([2, 1]);
    expect(summary.farthestActivity.distanceKm).toBeGreaterThan(700);
    expect(summary.signatureRoute?.passCount).toBe(4);
    expect(summary.favoritePlace.passCount).toBeGreaterThanOrEqual(4);
    expect(summary.tracks.length).toBe(7);
    expect(summary.bounds.south).toBeLessThan(42);
    expect(summary.bounds.north).toBeGreaterThan(48);
  });
});
