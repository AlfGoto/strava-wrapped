import { beforeEach, describe, expect, it } from "vitest";
import { generateWrapped } from "@/features/statistics/generate-wrapped";
import { makeActivity } from "@/features/statistics/test-fixtures";
import { useWrappedStore } from "./wrapped-store";

describe("wrapped-store", () => {
  beforeEach(() => {
    useWrappedStore.getState().reset();
  });

  it("starts empty under a nested state key", () => {
    const store = useWrappedStore.getState();
    expect(store.state).toEqual({ status: "empty" });
    expect("summary" in store.state).toBe(false);
  });

  it("setSummary stores the summary, reset returns to empty", () => {
    const summary = generateWrapped({
      activities: [
        makeActivity("a", "2024-02-01T08:00:00Z", "running", {
          distanceMeters: 10000,
        }),
        makeActivity("b", "2024-02-02T08:00:00Z", "cycling", {
          distanceMeters: 20000,
        }),
      ],
    });
    useWrappedStore.getState().setSummary(summary);
    const ready = useWrappedStore.getState().state;
    expect(ready.status).toBe("ready");
    if (ready.status === "ready") {
      expect(ready.summary).toEqual(summary);
    }
    useWrappedStore.getState().reset();
    expect(useWrappedStore.getState().state).toEqual({ status: "empty" });
  });

  it("does not expose a persist API", () => {
    expect("persist" in useWrappedStore).toBe(false);
  });
});
