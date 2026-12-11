import { describe, expect, it } from "vitest";
import { normalizedActivitySchema } from "./activity";

describe("normalizedActivitySchema", () => {
  it("keeps 0 and omits missing metrics", () => {
    const withZero = normalizedActivitySchema.parse({
      id: "a1",
      sportType: "running",
      startDate: "2024-01-15T08:00:00Z",
      distanceMeters: 0,
      elevationGainMeters: 0,
    });
    expect(withZero.distanceMeters).toBe(0);
    expect(withZero.elevationGainMeters).toBe(0);
    expect(withZero.movingTimeSeconds).toBeUndefined();
    expect("movingTimeSeconds" in withZero).toBe(false);

    const missing = normalizedActivitySchema.parse({
      id: "a2",
      sportType: "cycling",
      startDate: "2024-01-16T08:00:00Z",
    });
    expect(missing.distanceMeters).toBeUndefined();
    expect(missing.averageSpeedMps).toBeUndefined();
  });

  it("rejects an empty id", () => {
    const result = normalizedActivitySchema.safeParse({
      id: "",
      sportType: "running",
      startDate: "2024-01-15T08:00:00Z",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a gps track point", () => {
    const parsed = normalizedActivitySchema.parse({
      id: "a1",
      sportType: "hiking",
      startDate: "2024-06-01T06:00:00+02:00",
      utcOffsetMinutes: 120,
      gpsTrack: [{ lat: 45.8, lon: 6.8, elevationMeters: 4808 }],
    });
    expect(parsed.gpsTrack?.length).toBe(1);
    expect(parsed.utcOffsetMinutes).toBe(120);
  });

  it("rejects an invalid startDate", () => {
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "not-a-date",
      }).success,
    ).toBe(false);
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "2024-02-30",
      }).success,
    ).toBe(false);
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "1",
      }).success,
    ).toBe(false);
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "May 1, 2024",
      }).success,
    ).toBe(false);
  });

  it("rejects negative metrics and out-of-range offsets", () => {
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "2024-01-15T08:00:00Z",
        distanceMeters: -1,
      }).success,
    ).toBe(false);
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "2024-01-15T08:00:00Z",
        utcOffsetMinutes: 900,
      }).success,
    ).toBe(false);
    expect(
      normalizedActivitySchema.safeParse({
        id: "a1",
        sportType: "running",
        startDate: "2024-01-15T08:00:00Z",
        timezone: "Not/AZone",
      }).success,
    ).toBe(false);
  });
});
