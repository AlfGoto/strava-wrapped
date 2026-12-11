import { describe, expect, it } from "vitest";
import { haversineKm } from "./geo";
import { detectSignatureRoute, type RoutedActivity } from "./signature-route";

function loop(activityId: string, shift = 0, distanceMeters?: number): RoutedActivity {
  const base = [
    { lat: 48.83, lon: 2.43 },
    { lat: 48.836, lon: 2.45 },
    { lat: 48.842, lon: 2.44 },
    { lat: 48.838, lon: 2.425 },
    { lat: 48.83, lon: 2.43 },
  ];
  return {
    activityId,
    distanceMeters,
    points: base.map((point) => ({
      lat: point.lat + shift,
      lon: point.lon + shift * 0.5,
    })),
  };
}

describe("detectSignatureRoute", () => {
  it("picks the repeated route over a one-off and reports its typical distance", () => {
    const detection = detectSignatureRoute([
      loop("repeat-b", 0.0002, 6100),
      {
        activityId: "once",
        distanceMeters: 18000,
        points: [
          { lat: 45.92, lon: 6.87 },
          { lat: 45.9, lon: 6.91 },
          { lat: 45.88, lon: 6.95 },
        ],
      },
      loop("repeat-a", 0, 5000),
      loop("repeat-c", -0.0002, 5600),
    ]);
    expect(detection?.route?.activityIds).toEqual(["repeat-a", "repeat-b", "repeat-c"]);
    expect(detection?.route?.passCount).toBe(3);
    expect(detection?.route?.typicalDistanceMeters).toBe(5600);
    expect(detection?.route?.points.length).toBeGreaterThanOrEqual(2);
    expect(detection?.favoritePlace.passCount).toBeGreaterThanOrEqual(3);
    const anchor = detection?.route?.points[0];
    const place = detection?.favoritePlace;
    if (anchor !== undefined && place !== undefined) {
      expect(haversineKm(anchor, place)).toBeLessThan(5);
    }
  });

  it("treats the reversed direction as the same route", () => {
    const forward = loop("forward");
    const backward: RoutedActivity = {
      activityId: "backward",
      points: [...forward.points].reverse(),
    };
    const detection = detectSignatureRoute([
      forward,
      backward,
      {
        activityId: "other",
        points: [
          { lat: 41.38, lon: 2.17 },
          { lat: 41.4, lon: 2.2 },
          { lat: 41.42, lon: 2.16 },
        ],
      },
    ]);
    expect(detection?.route?.passCount).toBe(2);
    expect(detection?.route?.activityIds).toEqual(["backward", "forward"]);
  });

  it("does not merge a short lap with a much longer line", () => {
    const detection = detectSignatureRoute([
      loop("lap-a"),
      loop("lap-b", 0.0001),
      {
        activityId: "long",
        points: [
          { lat: 48.83, lon: 2.43 },
          { lat: 48.95, lon: 2.7 },
          { lat: 49.1, lon: 2.9 },
        ],
      },
    ]);
    expect(detection?.route?.activityIds).toEqual(["lap-a", "lap-b"]);
    expect(detection?.route?.activityIds).not.toContain("long");
  });

  it("omits a signature route when nothing repeats", () => {
    const detection = detectSignatureRoute([
      {
        activityId: "solo",
        points: [
          { lat: 48.85, lon: 2.35 },
          { lat: 48.86, lon: 2.36 },
        ],
      },
    ]);
    expect(detection?.route).toBeUndefined();
    expect(detection?.favoritePlace.passCount).toBe(1);
  });

  it("scores 400 long traces in under 500ms", () => {
    const activities: RoutedActivity[] = [];
    for (let index = 0; index < 400; index += 1) {
      const lat0 = 48 + (index % 20) * 0.08;
      const lon0 = 2 + Math.floor(index / 20) * 0.08;
      const points = [];
      for (let step = 0; step < 1500; step += 1) {
        points.push({
          lat: lat0 + step * 0.00002,
          lon: lon0 + Math.sin(step / 40) * 0.0003,
        });
      }
      activities.push({ activityId: `a-${index}`, points });
    }
    const started = performance.now();
    const detection = detectSignatureRoute(activities);
    expect(performance.now() - started).toBeLessThan(500);
    expect(detection?.favoritePlace).toBeDefined();
  });

  it("returns undefined without a real trace", () => {
    expect(detectSignatureRoute([])).toBeUndefined();
    expect(
      detectSignatureRoute([{ activityId: "dot", points: [{ lat: 48.85, lon: 2.35 }] }]),
    ).toBeUndefined();
  });
});
