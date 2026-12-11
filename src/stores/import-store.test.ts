import { beforeEach, describe, expect, it } from "vitest";
import { useImportStore } from "./import-store";

describe("import-store", () => {
  beforeEach(() => {
    useImportStore.getState().reset();
  });

  it("starts idle", () => {
    const state = useImportStore.getState();
    expect(state.status).toBe("idle");
    expect(state.file).toBeNull();
    expect(state.progress).toBe(0);
    expect(state.error).toBeNull();
  });

  it("selectFile moves to selected for a valid zip", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("selected");
    expect(state.file).toBe(file);
    expect(state.progress).toBe(0);
    expect(state.error).toBeNull();
  });

  it("selectFile moves to error for a non-zip file", () => {
    const file = new File(["notes"], "readme.txt", { type: "text/plain" });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("error");
    expect(state.file).toBeNull();
    expect(state.error).toBe(
      "Only a .zip file works. Drop the archive as downloaded — do not unzip it.",
    );
  });

  it("selectFile moves to error for an empty file", () => {
    const file = new File([], "strava.zip", { type: "application/zip" });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("error");
    expect(state.file).toBeNull();
    expect(state.error).toBe(
      "This file is empty. Choose your Strava export .zip.",
    );
  });

  it("setProgress moves to processing", () => {
    useImportStore.getState().setProgress(42);
    const state = useImportStore.getState();
    expect(state.status).toBe("processing");
    expect(state.progress).toBe(42);
    expect(state.error).toBeNull();
  });

  it("setError moves to error", () => {
    useImportStore.getState().setError("Could not read the archive.");
    const state = useImportStore.getState();
    expect(state.status).toBe("error");
    expect(state.error).toBe("Could not read the archive.");
  });

  it("reset returns to idle", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    useImportStore.getState().selectFile(file);
    useImportStore.getState().setProgress(10);
    useImportStore.getState().reset();
    const state = useImportStore.getState();
    expect(state.status).toBe("idle");
    expect(state.file).toBeNull();
    expect(state.progress).toBe(0);
    expect(state.error).toBeNull();
  });
});
