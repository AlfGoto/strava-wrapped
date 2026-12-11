import { describe, expect, it } from "vitest";
import { formatKilometers } from "./format-kilometers";

describe("formatKilometers", () => {
  it("formats meters as kilometers with one decimal", () => {
    expect(formatKilometers(42195)).toBe("42.2 km");
  });

  it("keeps a trailing zero for whole kilometers", () => {
    expect(formatKilometers(5000)).toBe("5.0 km");
  });
});
