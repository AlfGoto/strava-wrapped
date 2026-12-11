import { describe, expect, it } from "vitest";
import { lineWeightForZoom } from "./map-line-weight";

describe("lineWeightForZoom", () => {
  it("clamps heat weights at the documented zoom stops", () => {
    expect(lineWeightForZoom("heat", 8)).toBe(2.8);
    expect(lineWeightForZoom("heat", 10)).toBe(2.8);
    expect(lineWeightForZoom("heat", 13)).toBe(1.8);
    expect(lineWeightForZoom("heat", 16)).toBe(1.1);
    expect(lineWeightForZoom("heat", 18)).toBe(0.75);
    expect(lineWeightForZoom("heat", 20)).toBe(0.75);
  });

  it("interpolates linearly between zoom stops", () => {
    expect(lineWeightForZoom("heat", 11.5)).toBeCloseTo(2.3);
    expect(lineWeightForZoom("heat", 14.5)).toBeCloseTo(1.45);
    expect(lineWeightForZoom("dim", 11.5)).toBeCloseTo(1.225);
    expect(lineWeightForZoom("hot", 17)).toBeCloseTo(1.225);
  });

  it("returns the first stop when zoom is not finite", () => {
    expect(lineWeightForZoom("heat", Number.NaN)).toBe(2.8);
    expect(lineWeightForZoom("heat", Number.POSITIVE_INFINITY)).toBe(2.8);
    expect(lineWeightForZoom("heat", Number.NEGATIVE_INFINITY)).toBe(2.8);
  });

  it("keeps hot thicker than dim and halo thicker than heat at every stop", () => {
    for (const zoom of [10, 13, 16, 18]) {
      expect(lineWeightForZoom("hot", zoom)).toBeGreaterThan(
        lineWeightForZoom("dim", zoom),
      );
      expect(lineWeightForZoom("halo", zoom)).toBeGreaterThan(
        lineWeightForZoom("heat", zoom),
      );
    }
  });
});
