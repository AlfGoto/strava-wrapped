import { describe, expect, it } from "vitest";
import { makeActivity } from "../test-fixtures";
import { computeSocial } from "./crew";

describe("computeSocial", () => {
  it("ranks crew by activities then distance and keeps the top 5", () => {
    const summary = computeSocial(
      [
        makeActivity("a", "2024-01-01T08:00:00Z", "running", {
          distanceMeters: 1000,
          mentions: [
            { athleteId: "1", name: "Alex" },
            { athleteId: "2", name: "Sam" },
          ],
        }),
        makeActivity("b", "2024-01-02T08:00:00Z", "running", {
          distanceMeters: 9000,
          mentions: [{ athleteId: "1", name: "Alex" }],
        }),
        makeActivity("c", "2024-01-03T08:00:00Z", "cycling", {
          distanceMeters: 4000,
          mentions: [{ athleteId: "2", name: "Sam" }],
        }),
        makeActivity("d", "2024-01-04T08:00:00Z", "hiking", {
          distanceMeters: 500,
          mentions: [{ athleteId: "3", name: "Morgan" }],
        }),
        makeActivity("e", "2024-01-05T08:00:00Z", "walking", {
          mentions: [{ athleteId: "4", name: "Riley" }],
        }),
        makeActivity("f", "2024-01-06T08:00:00Z", "running", {
          distanceMeters: 800,
          mentions: [{ athleteId: "5", name: "Jordan" }],
        }),
        makeActivity("g", "2024-01-07T08:00:00Z", "running", {
          distanceMeters: 700,
          mentions: [{ athleteId: "6", name: "Casey" }],
        }),
        makeActivity("h", "2024-01-08T08:00:00Z", "running", {
          distanceMeters: 100,
          mentions: [
            { athleteId: "1", name: "Alex" },
            { athleteId: "1", name: "Alex Duplicate" },
          ],
        }),
      ],
      { kudosGiven: 12, likesGiven: 3, commentsWritten: 4 },
    );
    expect(summary?.crew.map((mate) => mate.athleteId)).toEqual(["1", "2", "5", "6", "3"]);
    expect(summary?.crew[0]).toEqual({
      athleteId: "1",
      name: "Alex",
      activityCount: 3,
      distanceMeters: 10100,
    });
    expect(summary?.crew[1]).toEqual({
      athleteId: "2",
      name: "Sam",
      activityCount: 2,
      distanceMeters: 5000,
    });
    expect(summary?.kudosGiven).toBe(12);
    expect(summary?.likesGiven).toBe(3);
    expect(summary?.commentsWritten).toBe(4);
    expect(summary?.crew).toHaveLength(5);
  });

  it("keeps supporter stats when nobody was mentioned", () => {
    expect(
      computeSocial([makeActivity("a", "2024-01-01T08:00:00Z", "running")], {
        kudosGiven: 2,
        likesGiven: 0,
        commentsWritten: 1,
      }),
    ).toEqual({
      crew: [],
      kudosGiven: 2,
      likesGiven: 0,
      commentsWritten: 1,
    });
  });

  it("returns undefined when crew and supporter stats are empty", () => {
    expect(computeSocial([makeActivity("a", "2024-01-01T08:00:00Z", "running")])).toBeUndefined();
    expect(
      computeSocial([], { kudosGiven: 0, likesGiven: 0, commentsWritten: 0 }),
    ).toBeUndefined();
  });
});
