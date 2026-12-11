import { describe, expect, it } from "vitest";
import { validateArchiveFile } from "./validate-archive-file";

describe("validateArchiveFile", () => {
  it("accepts a .zip with application/zip", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    expect(validateArchiveFile(file)).toBeNull();
  });

  it("accepts a .zip with application/x-zip-compressed", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/x-zip-compressed",
    });
    expect(validateArchiveFile(file)).toBeNull();
  });

  it("accepts a .zip when the browser leaves type empty", () => {
    const file = new File(["export"], "strava.ZIP", { type: "" });
    expect(validateArchiveFile(file)).toBeNull();
  });

  it("rejects an empty file", () => {
    const file = new File([], "strava.zip", { type: "application/zip" });
    expect(validateArchiveFile(file)).toBe(
      "This file is empty. Choose your Strava export .zip.",
    );
  });

  it("rejects a non-zip file", () => {
    const file = new File(["notes"], "readme.txt", { type: "text/plain" });
    expect(validateArchiveFile(file)).toBe(
      "Only a .zip file works. Drop the archive as downloaded — do not unzip it.",
    );
  });
});
