import { describe, expect, it } from "vitest";
import { getLocalDateTime } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeRecords } from "./personal";

describe("computeRecords", () => {
  it("returns no records without activities", () => {
    expect(computeRecords([])).toEqual({ bySport: [] });
  });

  it("keeps sport records isolated", () => {
    const timed = [
      makeActivity("run", "2024-02-01T07:00:00Z", "running", {
        distanceMeters: 10000,
        movingTimeSeconds: 2400,
        averageSpeedMps: 4.1,
        elevationGainMeters: 80,
      }),
      makeActivity("ride", "2024-02-02T07:00:00Z", "cycling", {
        distanceMeters: 80000,
        movingTimeSeconds: 9000,
        averageSpeedMps: 8.9,
        averagePowerWatts: 240,
        elevationGainMeters: 1200,
      }),
      makeActivity("swim", "2024-02-03T07:00:00Z", "swimming", {
        distanceMeters: 3000,
        movingTimeSeconds: 3600,
      }),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));

    const records = computeRecords(timed);
    const running = records.bySport.find((row) => row.sportType === "running");
    const cycling = records.bySport.find((row) => row.sportType === "cycling");
    const swimming = records.bySport.find((row) => row.sportType === "swimming");

    expect(running?.longestDistance).toEqual({
      activityId: "run",
      value: 10000,
    });
    expect(cycling?.longestDistance).toEqual({
      activityId: "ride",
      value: 80000,
    });
    expect(swimming?.fastestAverageSpeed?.activityId).toBe("swim");
    expect(cycling?.highestAveragePower).toEqual({
      activityId: "ride",
      value: 240,
    });
    expect(running?.highestAveragePower).toBeUndefined();
    expect(records.longestDuration).toEqual({
      activityId: "ride",
      value: 9000,
    });
    expect(records.biggestElevationGain).toEqual({
      activityId: "ride",
      value: 1200,
    });
  });

  it("does not treat missing metrics as zeros when picking maxima", () => {
    const timed = [
      makeActivity("a", "2024-02-01T07:00:00Z", "running", {
        distanceMeters: 0,
        movingTimeSeconds: 1000,
      }),
      makeActivity("b", "2024-02-02T07:00:00Z", "running"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    const running = computeRecords(timed).bySport[0];
    expect(running.longestDistance).toEqual({ activityId: "a", value: 0 });
    expect(running.fastestAverageSpeed?.activityId).toBe("a");
    expect(running.biggestElevationGain).toBeUndefined();
  });

  it("breaks equal records with the smaller activity id", () => {
    const timed = [
      makeActivity("b", "2024-02-01T07:00:00Z", "running", {
        movingTimeSeconds: 2000,
      }),
      makeActivity("a", "2024-02-02T07:00:00Z", "running", {
        movingTimeSeconds: 2000,
      }),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    expect(computeRecords(timed).longestDuration?.activityId).toBe("a");
  });

  it("picks the earlier day when activity counts tie", () => {
    const timed = [
      makeActivity("a", "2024-05-01T07:00:00Z", "running"),
      makeActivity("b", "2024-05-02T07:00:00Z", "running"),
    ].map((activity) => ({ activity, local: getLocalDateTime(activity) }));
    expect(computeRecords(timed).mostActiveDay?.dateKey).toBe("2024-05-01");
  });
});
