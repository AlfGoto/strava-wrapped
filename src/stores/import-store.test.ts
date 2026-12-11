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

  it("beginProcessing and reportProgress move through processing, then fail", () => {
    const file = new File(["export"], "strava.zip", {
      type: "application/zip",
    });
    useImportStore.getState().beginProcessing();
    expect(useImportStore.getState().status).toBe("idle");

    useImportStore.getState().selectFile(file);
    useImportStore.getState().beginProcessing();
    useImportStore.getState().reportProgress({
      phase: "parsing_gps",
      percent: 42.2,
      message: "Reading GPS tracks (1/2)",
    });
    const processing = useImportStore.getState();
    expect(processing.status).toBe("processing");
    if (processing.status === "processing") {
      expect(processing.phase).toBe("parsing_gps");
      expect(processing.percent).toBe(42);
      expect(processing.message).toBe("Reading GPS tracks (1/2)");
    }

    useImportStore.getState().fail("This zip could not be opened.");
    const failed = useImportStore.getState();
    expect(failed.status).toBe("error");
    expect("file" in failed).toBe(false);
    if (failed.status === "error") {
      expect(failed.message).toBe("This zip could not be opened.");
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
