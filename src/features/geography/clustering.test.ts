import { describe, expect, it } from "vitest";
import { clusterActivities } from "./clustering";

function track(
  activityId: string,
  lat: number,
  lon: number,
  spread = 0.01,
): { activityId: string; points: { lat: number; lon: number }[] } {
  return {
    activityId,
    points: [
      { lat, lon },
      { lat: lat + spread, lon: lon + spread * 0.4 },
    ],
  };
}

describe("clusterActivities", () => {
  it("splits countries, zooms home on the busiest cluster, and finds the farthest activity", () => {
    const paris = [
      track("paris-a", 48.84, 2.35),
      track("paris-b", 48.85, 2.36),
      track("paris-c", 48.86, 2.34),
      track("paris-d", 48.845, 2.37),
    ];
    const chamonix = [track("cham-a", 45.92, 6.87), track("cham-b", 45.91, 6.89)];
    const barcelona = [track("bcn-a", 41.39, 2.17)];
    const clustered = clusterActivities([...chamonix, ...barcelona, ...paris]);
    expect(clustered).toBeDefined();
    if (clustered === undefined) {
      return;
    }
    expect(clustered.home.activityIds).toEqual(["paris-a", "paris-b", "paris-c", "paris-d"]);
    expect(clustered.home.center.lat).toBeGreaterThan(48);
    expect(clustered.home.center.lat).toBeLessThan(49);
    expect(clustered.home.bounds.south).toBeLessThanOrEqual(48.84);
    expect(clustered.home.bounds.north).toBeGreaterThanOrEqual(48.86);
    expect(clustered.regions.map((region) => region.activityCount)).toEqual([2, 1]);
    expect(clustered.regions[0]?.activityIds).toEqual(["cham-a", "cham-b"]);
    expect(clustered.regions[1]?.activityIds).toEqual(["bcn-a"]);
    expect(clustered.home.distanceFromHomeKm).toBe(0);
    expect(clustered.home.heading).toBe("N");
    expect(clustered.regions[0]?.heading).toBe("SE");
    expect(clustered.regions[1]?.heading).toBe("S");
    expect(clustered.regions[0]?.distanceFromHomeKm).toBeGreaterThan(400);
    expect(clustered.regions[0]?.distanceFromHomeKm).toBeLessThan(550);
    expect(clustered.regions[1]?.distanceFromHomeKm).toBeGreaterThan(700);
    expect(clustered.regions[1]?.distanceFromHomeKm).toBeLessThan(950);
    expect(clustered.farthestActivity.activityId).toBe("bcn-a");
    expect(clustered.farthestActivity.distanceKm).toBeGreaterThan(700);
    expect(clustered.farthestActivity.distanceKm).toBeLessThan(950);
  });

  it("is independent of input order", () => {
    const activities = [
      track("paris-a", 48.85, 2.35),
      track("bcn-a", 41.39, 2.17),
      track("paris-b", 48.86, 2.36),
      track("cham-a", 45.92, 6.87),
    ];
    expect(clusterActivities(activities)).toEqual(
      clusterActivities([...activities].reverse()),
    );
  });

  it("keeps a single home cluster and still measures the farthest activity inside it", () => {
    const clustered = clusterActivities([
      track("near-a", 48.85, 2.35, 0.002),
      track("near-b", 48.851, 2.351, 0.002),
      track("edge", 48.95, 2.35, 0.002),
    ]);
    expect(clustered?.regions).toEqual([]);
    expect(clustered?.home.activityCount).toBe(3);
    expect(clustered?.farthestActivity.activityId).toBe("edge");
    expect(clustered?.farthestActivity.distanceKm).toBeGreaterThan(5);
  });

  it("prefers the tighter cluster when activity counts tie", () => {
    const wide = [track("a-wide", 48.85, 2.3, 0.002), track("b-wide", 49.05, 2.3, 0.002)];
    const tight = [track("z-tight", 41.39, 2.17, 0.001), track("y-tight", 41.4, 2.18, 0.001)];
    const clustered = clusterActivities([...wide, ...tight]);
    expect(clustered?.home.activityIds).toEqual(["y-tight", "z-tight"]);
    expect(clustered?.regions[0]?.activityIds).toEqual(["a-wide", "b-wide"]);
  });

  it("returns undefined when nothing is located", () => {
    expect(clusterActivities([])).toBeUndefined();
    expect(clusterActivities([{ activityId: "empty", points: [] }])).toBeUndefined();
  });
});
