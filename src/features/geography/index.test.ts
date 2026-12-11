import { describe, expect, it } from "vitest";
import { EXAMPLE_ACTIVITIES } from "@/features/wrapped/example-activities";
import { makeActivity } from "@/features/statistics/test-fixtures";
import { computeGeographySummary } from "./index";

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

  it("builds the example preview: Paris home, away regions, farthest city, repeated loop", () => {
    const summary = computeGeographySummary(EXAMPLE_ACTIVITIES);
    expect(summary).toBeDefined();
    if (summary === undefined) {
      return;
    }
    expect(summary.regionCount).toBe(3);
    expect(summary.home.activityCount).toBe(11);
    expect(summary.home.center.lat).toBeGreaterThan(48);
    expect(summary.home.center.lat).toBeLessThan(49);
    expect(summary.regions.map((region) => region.activityCount)).toEqual([3, 2]);
    expect(summary.farthestActivity.distanceKm).toBeGreaterThan(700);
    expect(summary.signatureRoute?.passCount).toBe(8);
    expect(summary.favoritePlace.passCount).toBeGreaterThanOrEqual(8);
    expect(summary.tracks.length).toBe(16);
    expect(summary.bounds.south).toBeLessThan(42);
    expect(summary.bounds.north).toBeGreaterThan(48);
  });
});
