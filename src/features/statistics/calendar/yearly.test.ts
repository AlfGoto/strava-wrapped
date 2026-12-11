import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeYearlyEvolution } from "./yearly";

function timedFrom(rows: Parameters<typeof makeActivity>[]) {
  return rows.map((args) => {
    const activity = makeActivity(...args);
    return { activity, local: getLocalDateTime(activity) };
  });
}

describe("computeYearlyEvolution", () => {
  it("is empty-safe", () => {
    expect(computeYearlyEvolution([])).toEqual({ years: [] });
  });

  it("fills silent years and picks the busiest year", () => {
    const yearly = computeYearlyEvolution(
      timedFrom([
        ["a", "2019-04-01T08:00:00Z", "running", { distanceMeters: 5000 }],
        ["b", "2021-01-02T08:00:00Z", "running", { distanceMeters: 3000 }],
        ["c", "2021-06-02T08:00:00Z", "cycling", { distanceMeters: 20000 }],
      ]),
    );

    expect(yearly.years).toEqual([
      { year: 2019, activityCount: 1, distanceMeters: 5000, movingTimeSeconds: undefined },
      { year: 2020, activityCount: 0, distanceMeters: undefined, movingTimeSeconds: undefined },
      { year: 2021, activityCount: 2, distanceMeters: 23000, movingTimeSeconds: undefined },
    ]);
    expect(yearly.biggestYear?.year).toBe(2021);
    expect(yearly.biggestYear?.activityCount).toBe(2);
  });

  it("breaks an activity tie with distance, then the earlier year", () => {
    const byDistance = computeYearlyEvolution(
      timedFrom([
        ["a", "2020-01-01T08:00:00Z", "running", { distanceMeters: 1000 }],
        ["b", "2022-01-01T08:00:00Z", "running", { distanceMeters: 4000 }],
      ]),
    );
    expect(byDistance.biggestYear?.year).toBe(2022);

    const byYear = computeYearlyEvolution(
      timedFrom([
        ["a", "2020-01-01T08:00:00Z", "running", { distanceMeters: 1000 }],
        ["b", "2022-01-01T08:00:00Z", "cycling", { distanceMeters: 1000 }],
      ]),
    );
    expect(byYear.biggestYear?.year).toBe(2020);

    const missingDistance = computeYearlyEvolution(
      timedFrom([
        ["a", "2018-01-01T08:00:00Z", "running"],
        ["b", "2019-01-01T08:00:00Z", "running", { distanceMeters: 0 }],
      ]),
    );
    expect(missingDistance.biggestYear?.year).toBe(2019);
  });
});
