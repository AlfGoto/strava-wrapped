import { beforeEach, describe, expect, it } from "vitest";
import {
  EXAMPLE_ACTIVITIES,
  EXAMPLE_COMMUNITY,
  EXAMPLE_GEAR_TYPES,
} from "@/features/wrapped/example-activities";
import { generateWrapped } from "@/features/statistics/generate-wrapped";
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

  it("loadExampleData uses generateWrapped on the example activities", () => {
    useWrappedStore.getState().loadExampleData();
    const view = useWrappedStore.getState().state;
    expect(view.status).toBe("ready");
    if (view.status !== "ready") {
      return;
    }
    expect(view.isExampleData).toBe(true);
    expect(view.summary).toEqual(
      generateWrapped({
        activities: EXAMPLE_ACTIVITIES,
        community: EXAMPLE_COMMUNITY,
        gearTypes: EXAMPLE_GEAR_TYPES,
      }),
    );
    expect(view.summary.totals.activityCount).toBe(EXAMPLE_ACTIVITIES.length);
    expect(view.summary.gear?.ranking.length).toBeGreaterThan(1);
    expect(view.summary.social?.crew.map((mate) => mate.name)).toEqual(
      expect.arrayContaining(["Alex", "Sam", "Morgan"]),
    );
    expect(view.summary.social?.kudosGiven).toBe(EXAMPLE_COMMUNITY.kudosGiven);
    expect(view.summary.insights.length).toBeGreaterThan(0);
  });

  it("setSummary marks real data, reset returns to empty", () => {
    const summary = generateWrapped({
      activities: EXAMPLE_ACTIVITIES.slice(0, 12),
    });
    useWrappedStore.getState().setSummary(summary);
    const ready = useWrappedStore.getState().state;
    expect(ready.status).toBe("ready");
    if (ready.status === "ready") {
      expect(ready.isExampleData).toBe(false);
      expect(ready.summary).toEqual(summary);
    }
    useWrappedStore.getState().reset();
    expect(useWrappedStore.getState().state).toEqual({ status: "empty" });
  });

  it("does not expose a persist API", () => {
    expect("persist" in useWrappedStore).toBe(false);
  });
});
