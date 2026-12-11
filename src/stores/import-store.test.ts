import { beforeEach, describe, expect, it } from "vitest";
import { useImportStore } from "./import-store";

describe("import-store", () => {
  beforeEach(() => {
    useImportStore.getState().reset();
  });

  it("starts idle", () => {
    const state = useImportStore.getState();
    expect(state.status).toBe("idle");
    expect("file" in state).toBe(false);
    expect("message" in state).toBe(false);
  });

  it("selectFile moves to selected for a valid zip", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("selected");
    if (state.status === "selected") {
      expect(state.file).toBe(file);
    }
  });

  it("selectFile moves to error for a non-zip file", () => {
    const file = new File(["notes"], "readme.txt", { type: "text/plain" });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("error");
    expect("file" in state).toBe(false);
    if (state.status === "error") {
      expect(state.message).toBe(
        "Only a .zip file works. Drop the archive as downloaded — do not unzip it.",
      );
    }
  });

  it("selectFile moves to error for an empty file", () => {
    const file = new File([], "strava.zip", { type: "application/zip" });
    useImportStore.getState().selectFile(file);
    const state = useImportStore.getState();
    expect(state.status).toBe("error");
    expect("file" in state).toBe(false);
    if (state.status === "error") {
      expect(state.message).toBe(
        "This file is empty. Choose your Strava export .zip.",
      );
    }
  });

  it("reset returns to idle", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    useImportStore.getState().selectFile(file);
    useImportStore.getState().reset();
    const state = useImportStore.getState();
    expect(state.status).toBe("idle");
    expect("file" in state).toBe(false);
    expect("message" in state).toBe(false);
  });
});
