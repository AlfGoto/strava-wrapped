import { create } from "zustand";
import {
  EXAMPLE_ACTIVITIES,
  EXAMPLE_COMMUNITY,
  EXAMPLE_GEAR_TYPES,
} from "@/features/wrapped/example-activities";
import { generateWrapped } from "@/features/statistics/generate-wrapped";
import type { WrappedSummary } from "@/lib/types/wrapped";

type WrappedViewState =
  | { status: "empty" }
  | { status: "ready"; summary: WrappedSummary; isExampleData: boolean };

type WrappedStore = {
  state: WrappedViewState;
  setSummary: (summary: WrappedSummary) => void;
  loadExampleData: () => void;
  reset: () => void;
};

export const useWrappedStore = create<WrappedStore>((set) => ({
  state: { status: "empty" },
  setSummary: (summary) =>
    set({
      state: { status: "ready", summary, isExampleData: false },
    }),
  loadExampleData: () =>
    set({
      state: {
        status: "ready",
        summary: generateWrapped({
          activities: EXAMPLE_ACTIVITIES,
          community: EXAMPLE_COMMUNITY,
          gearTypes: EXAMPLE_GEAR_TYPES,
        }),
        isExampleData: true,
      },
    }),
  reset: () => set({ state: { status: "empty" } }),
}));
