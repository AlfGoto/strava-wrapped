import { describe, expect, it } from "vitest";
import { simplifyTrack } from "./simplify";

describe("simplifyTrack", () => {
  it("drops colinear points and keeps the endpoints", () => {
    const points = [
      { lat: 48, lon: 2 },
      { lat: 48.01, lon: 2 },
      { lat: 48.02, lon: 2 },
      { lat: 48.03, lon: 2 },
    ];
    const simplified = simplifyTrack(points, 10);
    expect(simplified).toEqual([points[0], points[3]]);
  });

  it("keeps a corner farther than the tolerance", () => {
    const points = [
      { lat: 48, lon: 2 },
      { lat: 48.02, lon: 2 },
      { lat: 48.02, lon: 2.02 },
    ];
    expect(simplifyTrack(points, 15)).toEqual(points);
  });

  it("keeps every bend when the tolerance is zero", () => {
    const points = [
      { lat: 48.85, lon: 2.35 },
      { lat: 48.86, lon: 2.36 },
      { lat: 48.85, lon: 2.37 },
    ];
    expect(simplifyTrack(points, 0)).toEqual(points);
  });

  it("returns a copy for a track shorter than three points", () => {
    const points = [{ lat: 45.9, lon: 6.8, elevationMeters: 1000 }];
    const simplified = simplifyTrack(points, 20);
    expect(simplified).toEqual(points);
    expect(simplified).not.toBe(points);
  });

  it("does not mutate the input", () => {
    const points = [
      { lat: 41.38, lon: 2.17 },
      { lat: 41.39, lon: 2.18 },
      { lat: 41.4, lon: 2.19 },
      { lat: 41.41, lon: 2.17 },
    ];
    const before = points.map((point) => ({ ...point }));
    simplifyTrack(points, 30);
    expect(points).toEqual(before);
  });
});
