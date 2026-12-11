import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeSportBreakdown } from "./breakdown";

describe("computeSportBreakdown", () => {
  it("returns no rows without activities", () => {
    expect(computeSportBreakdown([])).toEqual([]);
  });

  it("splits mixed sports without combining incompatible metrics", () => {
    const timed = [
      makeActivity("run", "2024-02-01T07:00:00Z", "running", {
        distanceMeters: 10000,
        movingTimeSeconds: 3000,
      }),
      makeActivity("ride", "2024-02-02T07:00:00Z", "cycling", {
        distanceMeters: 40000,
        averagePowerWatts: 220,
      }),
      makeActivity("swim", "2024-02-03T07:00:00Z", "swimming", {
        distanceMeters: 2000,
      }),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));

    const sports = computeSportBreakdown(timed);
    expect(sports.map((row) => row.sportType)).toEqual([
      "running",
      "cycling",
      "swimming",
    ]);
    expect(sports[0].sharePercent).toBeCloseTo(100 / 3);
    expect(sports.find((row) => row.sportType === "cycling")?.distanceMeters).toBe(
      40000,
    );
    expect(sports.find((row) => row.sportType === "running")?.distanceMeters).toBe(
      10000,
    );
  });

  it("breaks activity-count ties with canonical sport order", () => {
    const timed = [
      makeActivity("c1", "2024-02-01T07:00:00Z", "cycling"),
      makeActivity("r1", "2024-02-02T07:00:00Z", "running"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    expect(computeSportBreakdown(timed).map((row) => row.sportType)).toEqual([
      "running",
      "cycling",
    ]);
  });
});
