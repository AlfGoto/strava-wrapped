import { describe, expect, it } from "vitest";
import { makeActivity } from "../test-fixtures";
import { computeGearRanking } from "./ranking";

describe("computeGearRanking", () => {
  it("ranks gear by distance and labels shoes and bikes from the catalog", () => {
    const ranking = computeGearRanking(
      [
        makeActivity("a", "2024-01-01T08:00:00Z", "running", {
          gearName: "Daily",
          distanceMeters: 5000,
          movingTimeSeconds: 1800,
        }),
        makeActivity("b", "2024-01-02T08:00:00Z", "running", {
          gearName: "Daily",
          distanceMeters: 3000,
          movingTimeSeconds: 900,
        }),
        makeActivity("c", "2024-01-03T08:00:00Z", "cycling", {
          gearName: "Road bike",
          distanceMeters: 20000,
          movingTimeSeconds: 3600,
        }),
        makeActivity("d", "2024-01-04T08:00:00Z", "hiking", {
          gearName: "Poles",
          distanceMeters: 1000,
        }),
        makeActivity("e", "2024-01-05T08:00:00Z", "walking"),
      ],
      { Daily: "shoe", "Acme Flow Daily": "shoe", "Road bike": "bike" },
    );
    expect(ranking?.ranking).toEqual([
      {
        name: "Road bike",
        kind: "bike",
        activityCount: 1,
        distanceMeters: 20000,
        movingTimeSeconds: 3600,
      },
      {
        name: "Daily",
        kind: "shoe",
        activityCount: 2,
        distanceMeters: 8000,
        movingTimeSeconds: 2700,
      },
      {
        name: "Poles",
        kind: "gear",
        activityCount: 1,
        distanceMeters: 1000,
        movingTimeSeconds: undefined,
      },
    ]);
  });

  it("returns undefined when no activity has gear", () => {
    expect(
      computeGearRanking([
        makeActivity("a", "2024-01-01T08:00:00Z", "running", { distanceMeters: 1000 }),
      ]),
    ).toBeUndefined();
    expect(computeGearRanking([])).toBeUndefined();
  });
});
