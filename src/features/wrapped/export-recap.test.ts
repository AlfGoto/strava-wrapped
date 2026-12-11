import { describe, expect, it, vi } from "vitest";
import {
  RECAP_CARD_BACKGROUND,
  RECAP_EXPORT_ERROR,
  RECAP_PNG_FILENAME,
  RECAP_SHARE_TITLE,
  deliverRecapPng,
  isShareCancellation,
  recapCaptureOptions,
  recapPngFile,
  recapShareSupport,
} from "./export-recap";

describe("recap png export", () => {
  it("names the file and keeps a dark high-resolution capture", () => {
    expect(RECAP_PNG_FILENAME).toBe("strava-wrapped-all-time.png");
    expect(RECAP_EXPORT_ERROR).toBe("Could not export this recap.");
    expect(recapCaptureOptions()).toEqual({
      pixelRatio: 2,
      backgroundColor: RECAP_CARD_BACKGROUND,
    });
    expect(RECAP_CARD_BACKGROUND).toBe("#16131f");
  });

  it("builds a png file from the captured blob", () => {
    const file = recapPngFile(new Blob(["recap"], { type: "image/png" }));
    expect(file.name).toBe(RECAP_PNG_FILENAME);
    expect(file.type).toBe("image/png");
    expect(file.size).toBe(5);
  });

  it("detects a dismissed share sheet", () => {
    expect(isShareCancellation({ name: "AbortError" })).toBe(true);
    expect(isShareCancellation(new Error("nope"))).toBe(false);
    expect(isShareCancellation(null)).toBe(false);
    expect(isShareCancellation("AbortError")).toBe(false);
  });

  it("ignores a navigator that cannot share files", () => {
    expect(recapShareSupport(undefined)).toBeUndefined();
    expect(recapShareSupport({})).toBeUndefined();
    expect(
      recapShareSupport({
        share: () => Promise.resolve(),
      }),
    ).toBeUndefined();
  });

  it("downloads when file sharing is unavailable", async () => {
    const download = vi.fn();
    const share = vi.fn();
    const outcome = await deliverRecapPng(
      new Blob(["recap"], { type: "image/png" }),
      {
        canShare: () => false,
        share,
      },
      download,
    );
    expect(outcome).toBe("downloaded");
    expect(share).not.toHaveBeenCalled();
    expect(download).toHaveBeenCalledOnce();
    expect(download).toHaveBeenCalledWith(
      expect.objectContaining({
        name: RECAP_PNG_FILENAME,
        type: "image/png",
      }),
    );
  });

  it("shares the png when the browser accepts the file", async () => {
    const download = vi.fn();
    const share = vi.fn(() => Promise.resolve());
    const outcome = await deliverRecapPng(
      new Blob(["recap"], { type: "image/png" }),
      {
        canShare: () => true,
        share,
      },
      download,
    );
    expect(outcome).toBe("shared");
    expect(download).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledOnce();
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ title: RECAP_SHARE_TITLE }),
    );
  });

  it("does not download when the share sheet is dismissed", async () => {
    const download = vi.fn();
    const outcome = await deliverRecapPng(
      new Blob(["recap"], { type: "image/png" }),
      {
        canShare: () => true,
        share: () => Promise.reject({ name: "AbortError" }),
      },
      download,
    );
    expect(outcome).toBe("cancelled");
    expect(download).not.toHaveBeenCalled();
  });

  it("falls back to download when sharing fails", async () => {
    const download = vi.fn();
    const outcome = await deliverRecapPng(
      new Blob(["recap"], { type: "image/png" }),
      {
        canShare: () => {
          throw new Error("unsupported");
        },
        share: () => Promise.resolve(),
      },
      download,
    );
    expect(outcome).toBe("downloaded");
    expect(download).toHaveBeenCalledOnce();
  });

  it("falls back to download when the share call rejects", async () => {
    const download = vi.fn();
    const outcome = await deliverRecapPng(
      new Blob(["recap"], { type: "image/png" }),
      {
        canShare: () => true,
        share: () => Promise.reject(new Error("failed")),
      },
      download,
    );
    expect(outcome).toBe("downloaded");
    expect(download).toHaveBeenCalledOnce();
  });
});
