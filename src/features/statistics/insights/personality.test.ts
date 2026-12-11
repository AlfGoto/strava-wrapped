import { describe, expect, it } from "vitest";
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

  it("detects the consistency monster from a 7-day streak", () => {
    const insights = wrap([
      makeActivity("d1", "2024-01-01T08:00:00Z", "running"),
      makeActivity("d2", "2024-01-02T08:00:00Z", "running"),
      makeActivity("d3", "2024-01-03T08:00:00Z", "running"),
      makeActivity("d4", "2024-01-04T08:00:00Z", "running"),
      makeActivity("d5", "2024-01-05T08:00:00Z", "running"),
      makeActivity("d6", "2024-01-06T08:00:00Z", "running"),
      makeActivity("d7", "2024-01-07T08:00:00Z", "running"),
    ]);
    expect(insights.some((row) => row.id === "consistency-monster")).toBe(true);
  });

  it("detects the mountain hunter from total elevation", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-01T08:00:00Z", "hiking", {
        elevationGainMeters: 12000,
      }),
    ]);
    expect(insights[0].id).toBe("mountain-hunter");
    expect(insights[0].title).toBe("The Mountain Hunter");
  });

  it("detects the endurance machine from long moving time", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-01T08:00:00Z", "cycling", {
        movingTimeSeconds: 7200,
        distanceMeters: 600_000,
      }),
    ]);
    expect(insights.some((row) => row.id === "endurance-machine")).toBe(true);
  });

  it("detects the weekend explorer when half the work is Sat/Sun", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-06T10:00:00Z", "running"),
      makeActivity("b", "2024-01-07T10:00:00Z", "running"),
    ]);
    expect(insights.some((row) => row.id === "weekend-explorer")).toBe(true);
  });

  it("detects speed within a sport and ignores slower incompatible sports", () => {
    const insights = wrap([
      makeActivity("ride", "2024-01-01T08:00:00Z", "cycling", {
        averageSpeedMps: 9,
      }),
      makeActivity("run", "2024-01-02T08:00:00Z", "running", {
        averageSpeedMps: 2,
      }),
    ]);
    expect(insights.some((row) => row.id === "speed-addict")).toBe(true);
  });

  it("detects the urban explorer from three sports", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-01T08:00:00Z", "running"),
      makeActivity("b", "2024-01-02T08:00:00Z", "cycling"),
      makeActivity("c", "2024-01-03T08:00:00Z", "swimming"),
    ]);
    expect(insights.some((row) => row.id === "urban-explorer")).toBe(true);
  });

  it("falls back to the dedicated athlete", () => {
    const insights = wrap([
      makeActivity("a", "2024-01-03T12:00:00Z", "running", {
        distanceMeters: 1000,
        movingTimeSeconds: 600,
      }),
    ]);
    expect(insights.map((row) => row.id)).toEqual(["dedicated-athlete"]);
  });
});
