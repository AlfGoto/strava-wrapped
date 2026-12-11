import { create } from "zustand";
import { validateArchiveFile } from "@/features/importer/validate-archive-file";
import type { ImportPhase } from "@/features/importer/protocol";

type ImportState =
  | { status: "idle" }
  | { status: "selected"; file: File }
  | {
      status: "processing";
      phase: ImportPhase;
      percent: number;
      message: string;
    }
  | { status: "error"; message: string };

type ImportActions = {
  selectFile: (file: File) => void;
  reset: () => void;
  beginProcessing: () => void;
  reportProgress: (update: {
    phase: ImportPhase;
    percent: number;
    message: string;
  }) => void;
  fail: (message: string) => void;
};

export const useImportStore = create<ImportState & ImportActions>((set, get) => {
  const actions: ImportActions = {
    selectFile: (file) => {
      const message = validateArchiveFile(file);
      if (message) {
        set({ status: "error", message, ...actions }, true);
        return;
      }
      set({ status: "selected", file, ...actions }, true);
    },
    reset: () => {
      set({ status: "idle", ...actions }, true);
    },
    beginProcessing: () => {
      if (get().status !== "selected") {
        return;
      }
      set(
        {
          status: "processing",
          phase: "unzipping",
          percent: 0,
          message: "Opening the archive",
          ...actions,
        },
        true,
      );
    },
    reportProgress: (update) => {
      if (get().status !== "processing" || !Number.isFinite(update.percent)) {
        return;
      }
      const percent = Math.min(100, Math.max(0, Math.round(update.percent)));
      set(
        {
          status: "processing",
          phase: update.phase,
          percent,
          message: update.message,
          ...actions,
        },
        true,
      );
    },
    fail: (message) => {
      set({ status: "error", message, ...actions }, true);
    },
  };

  return { status: "idle", ...actions };
});
