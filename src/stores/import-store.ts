"use client";

import { create } from "zustand";
import { validateArchiveFile } from "@/features/importer/validate-archive-file";

export type ImportStatus = "idle" | "selected" | "processing" | "error";

type ImportStore = {
  status: ImportStatus;
  file: File | null;
  progress: number;
  error: string | null;
  selectFile: (file: File) => void;
  setProgress: (progress: number) => void;
  setError: (message: string) => void;
  reset: () => void;
};

export const useImportStore = create<ImportStore>((set) => ({
  status: "idle",
  file: null,
  progress: 0,
  error: null,
  selectFile: (file) => {
    const message = validateArchiveFile(file);
    if (message) {
      set({ status: "error", file: null, progress: 0, error: message });
      return;
    }
    set({ status: "selected", file, progress: 0, error: null });
  },
  setProgress: (progress) => {
    set({ status: "processing", progress, error: null });
  },
  setError: (message) => {
    set({ status: "error", error: message });
  },
  reset: () => {
    set({ status: "idle", file: null, progress: 0, error: null });
  },
}));
