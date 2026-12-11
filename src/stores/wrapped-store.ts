import { create } from "zustand";
import type { WrappedSummary } from "@/lib/types/wrapped";

type WrappedViewState =
  | { status: "empty" }
  | { status: "ready"; summary: WrappedSummary };

type WrappedStore = {
  state: WrappedViewState;
  setSummary: (summary: WrappedSummary) => void;
  reset: () => void;
};

export const useWrappedStore = create<WrappedStore>((set) => ({
  state: { status: "empty" },
  setSummary: (summary) =>
    set({
      state: { status: "ready", summary },
    }),
  reset: () => set({ state: { status: "empty" } }),
}));
