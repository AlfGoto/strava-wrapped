import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeTotals } from "./totals";

describe("computeTotals", () => {
  it("returns empty totals for zero activities", () => {
    expect(computeTotals([])).toEqual({
      activityCount: 0,
      distinctActiveDays: 0,
      distinctSports: 0,
    });
  });

  it("sums only defined metrics and keeps a true 0", () => {
    const timed = [
      makeActivity("a", "2024-01-15T08:00:00Z", "running", {
        distanceMeters: 5000,
        movingTimeSeconds: 1800,
        elevationGainMeters: 0,
      }),
      makeActivity("b", "2024-01-16T08:00:00Z", "cycling", {
        distanceMeters: 0,
      }),
      makeActivity("c", "2024-01-16T18:00:00Z", "running"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));

    const totals = computeTotals(timed);
    expect(totals.activityCount).toBe(3);
    expect(totals.distanceMeters).toBe(5000);
    expect(totals.movingTimeSeconds).toBe(1800);
    expect(totals.elevationGainMeters).toBe(0);
    expect(totals.distinctActiveDays).toBe(2);
    expect(totals.distinctSports).toBe(2);
    expect(totals.firstActivityStartDate).toBe("2024-01-15T08:00:00Z");
    expect(totals.lastActivityStartDate).toBe("2024-01-16T18:00:00Z");
  });

  it("leaves distance undefined when every activity omits it", () => {
    const timed = [
      makeActivity("a", "2024-01-15T08:00:00Z", "swimming"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    expect(computeTotals(timed).distanceMeters).toBeUndefined();
    expect(computeTotals(timed).elevationGainMeters).toBeUndefined();
  });
});
