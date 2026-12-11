import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeElevationComparisons, FAMOUS_PEAKS } from "./elevation";

describe("computeElevationComparisons", () => {
  it("returns empty equivalents without elevation data", () => {
    const timed = [
      makeActivity("a", "2024-01-01T08:00:00Z", "running"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    const result = computeElevationComparisons(timed);
    expect(result.totalElevationGainMeters).toBeUndefined();
    expect(result.averageElevationGainMeters).toBeUndefined();
    expect(result.peakEquivalents).toEqual([]);
    expect(result.monthlyElevation[0].elevationGainMeters).toBeUndefined();
  });

  it("averages only activities that recorded elevation", () => {
    const timed = [
      makeActivity("a", "2024-01-01T08:00:00Z", "hiking", {
        elevationGainMeters: 1000,
      }),
      makeActivity("b", "2024-01-02T08:00:00Z", "hiking"),
      makeActivity("c", "2024-01-03T08:00:00Z", "hiking", {
        elevationGainMeters: 0,
      }),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    const result = computeElevationComparisons(timed);
    expect(result.totalElevationGainMeters).toBe(1000);
    expect(result.averageElevationGainMeters).toBe(500);
    expect(result.biggestClimb).toEqual({ activityId: "a", value: 1000 });
  });

  it("emits deterministic peak equivalents", () => {
    const timed = [
      makeActivity("a", "2024-08-01T08:00:00Z", "hiking", {
        elevationGainMeters: 8849,
      }),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    const result = computeElevationComparisons(timed);
    expect(result.peakEquivalents.map((peak) => peak.name)).toEqual(
      FAMOUS_PEAKS.map((peak) => peak.name),
    );
    const everest = result.peakEquivalents.find((peak) => peak.name === "Everest");
    expect(everest?.times).toBe(1);
    const eiffel = result.peakEquivalents.find(
      (peak) => peak.name === "Eiffel Tower",
    );
    expect(eiffel?.times).toBeCloseTo(8849 / 330);
  });
});
