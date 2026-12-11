import { describe, expect, it } from "vitest";
import type { SportType } from "@/lib/schemas/activity";
import { computeTotals } from "../calculations/totals";
import { computeCalendar } from "../calendar/rhythm";
import { computeElevationComparisons } from "../comparisons/elevation";
import { getLocalDateTime, type TimedActivity } from "../local-time";
import { makeActivity } from "../test-fixtures";
import { computeInsights } from "./personality";

function wrap(activities: ReturnType<typeof makeActivity>[]) {
  const timed: TimedActivity[] = activities.map((activity) => ({
    activity,
    local: getLocalDateTime(activity),
  }));
  return computeInsights({
    timed,
    totals: computeTotals(timed),
    calendar: computeCalendar(timed),
    comparisons: computeElevationComparisons(timed),
  });
}

function consecutive(
  count: number,
  sportType: SportType,
  fields: Parameters<typeof makeActivity>[3] = {},
) {
  const activities = [];
  for (let i = 0; i < count; i += 1) {
    const day = String(i + 1).padStart(2, "0");
    activities.push(
      makeActivity(`n${i}`, `2024-03-${day}T08:00:00Z`, sportType, fields),
    );
  }
  return activities;
}

describe("computeInsights", () => {
  it("returns nothing without activities", () => {
    expect(
      computeInsights({
        timed: [],
        totals: computeTotals([]),
        calendar: computeCalendar([]),
        comparisons: computeElevationComparisons([]),
      }),
    ).toEqual([]);
  });

  it("uses an honest fallback below 10 activities", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-01T08:00:00Z", "hiking", {
        elevationGainMeters: 12000,
        distanceMeters: 600_000,
        movingTimeSeconds: 7200,
      }),
    ]);
    expect(insights.map((row) => row.id)).toEqual(["getting-started"]);
  });

  it("detects the consistency monster from a 10-day streak", () => {
    const insights = wrap(consecutive(10, "running"));
    expect(insights.some((row) => row.id === "consistency-monster")).toBe(true);
  });

  it("detects the mountain hunter from elevation rate", () => {
    const insights = wrap(
      consecutive(10, "hiking", {
        elevationGainMeters: 400,
        distanceMeters: 8000,
      }),
    );
    expect(insights.some((row) => row.id === "mountain-hunter")).toBe(true);
    expect(
      insights.find((row) => row.id === "mountain-hunter")?.title,
    ).toBe("The Mountain Hunter");
  });

  it("detects the endurance machine from km per active month", () => {
    const insights = wrap(
      consecutive(10, "cycling", {
        movingTimeSeconds: 7200,
        distanceMeters: 40000,
      }),
    );
    expect(insights.some((row) => row.id === "endurance-machine")).toBe(true);
  });

  it("detects the weekend explorer from weekend share", () => {
    const insights = wrap([
      makeActivity("a", "2024-03-02T10:00:00Z", "running"),
      makeActivity("b", "2024-03-03T10:00:00Z", "running"),
      makeActivity("c", "2024-03-09T10:00:00Z", "running"),
      makeActivity("d", "2024-03-10T10:00:00Z", "running"),
      makeActivity("e", "2024-03-16T10:00:00Z", "running"),
      makeActivity("f", "2024-03-17T10:00:00Z", "running"),
      makeActivity("g", "2024-03-23T10:00:00Z", "running"),
      makeActivity("h", "2024-03-24T10:00:00Z", "running"),
      makeActivity("i", "2024-03-04T10:00:00Z", "running"),
      makeActivity("j", "2024-03-05T10:00:00Z", "running"),
    ]);
    expect(insights.some((row) => row.id === "weekend-explorer")).toBe(true);
  });

  it("detects speed against per-sport thresholds and ignores GPS glitches", () => {
    const insights = wrap([
      ...consecutive(9, "cycling", {
        averageSpeedMps: 9,
        distanceMeters: 20000,
        movingTimeSeconds: 2200,
      }),
      makeActivity("glitch", "2024-03-20T08:00:00Z", "running", {
        averageSpeedMps: 40,
        distanceMeters: 30,
        movingTimeSeconds: 2,
      }),
    ]);
    expect(insights.some((row) => row.id === "speed-addict")).toBe(true);
    const speed = insights.find((row) => row.id === "speed-addict");
    expect(speed?.evidence.some((row) => row.label.includes("cycling"))).toBe(
      true,
    );
    expect(speed?.evidence.some((row) => row.label.includes("running"))).toBe(
      false,
    );
  });

  it("does not treat one fast outing among many slow ones as speed-addict", () => {
    const insights = wrap([
      ...consecutive(20, "cycling", {
        averageSpeedMps: 5,
        distanceMeters: 20000,
        movingTimeSeconds: 4000,
      }),
      makeActivity("fast", "2024-04-01T08:00:00Z", "cycling", {
        averageSpeedMps: 9,
        distanceMeters: 20000,
        movingTimeSeconds: 2200,
      }),
    ]);
    expect(insights.some((row) => row.id === "speed-addict")).toBe(false);
  });

  it("detects the multi-sport athlete from three sports", () => {
    const insights = wrap([
      ...consecutive(4, "running"),
      makeActivity("b1", "2024-04-01T08:00:00Z", "cycling"),
      makeActivity("b2", "2024-04-02T08:00:00Z", "cycling"),
      makeActivity("b3", "2024-04-03T08:00:00Z", "cycling"),
      makeActivity("c1", "2024-04-04T08:00:00Z", "swimming"),
      makeActivity("c2", "2024-04-05T08:00:00Z", "swimming"),
      makeActivity("c3", "2024-04-06T08:00:00Z", "swimming"),
    ]);
    expect(insights.some((row) => row.id === "multi-sport-athlete")).toBe(true);
    expect(
      insights.find((row) => row.id === "multi-sport-athlete")?.title,
    ).toBe("The Multi-Sport Athlete");
  });

  it("falls back to the dedicated athlete", () => {
    const insights = wrap([
      makeActivity("a0", "2024-01-01T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a1", "2024-01-08T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a2", "2024-01-15T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a3", "2024-01-22T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a4", "2024-01-29T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a5", "2024-02-05T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a6", "2024-02-12T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a7", "2024-02-19T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a8", "2024-02-26T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
      makeActivity("a9", "2024-03-04T12:00:00Z", "running", {
        distanceMeters: 3000,
        movingTimeSeconds: 1200,
      }),
    ]);
    expect(insights.map((row) => row.id)).toEqual(["dedicated-athlete"]);
  });
});
