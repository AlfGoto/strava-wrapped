import { create } from "zustand";
import { validateArchiveFile } from "@/features/importer/validate-archive-file";

type ImportState =
  | { status: "idle" }
  | { status: "selected"; file: File }
  | { status: "error"; message: string };

type ImportActions = {
  selectFile: (file: File) => void;
  reset: () => void;
};

export const useImportStore = create<ImportState & ImportActions>(
  (set, get) => ({
    status: "idle",
    selectFile: (file) => {
      const actions = { selectFile: get().selectFile, reset: get().reset };
      const message = validateArchiveFile(file);
      if (message) {
        set({ status: "error", message, ...actions }, true);
        return;
      }
      set({ status: "selected", file, ...actions }, true);
    },
    reset: () => {
      set(
        {
          status: "idle",
          selectFile: get().selectFile,
          reset: get().reset,
        },
        true,
      );
    },
  }),
);
