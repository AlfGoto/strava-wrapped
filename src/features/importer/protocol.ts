import type { WrappedSummary } from "@/lib/types/wrapped";

export type ImportPhase =
  | "unzipping"
  | "parsing_csv"
  | "parsing_gps"
  | "computing_stats";

export type ImportWorkerProgress = {
  type: "progress";
  phase: ImportPhase;
  percent: number;
  current: number;
  total: number;
  message: string;
};

export type ImportWorkerOutbound =
  | ImportWorkerProgress
  | { type: "done"; summary: WrappedSummary; warnings: number }
  | { type: "error"; message: string };

const PHASE_LABEL: Record<ImportPhase, string> = {
  unzipping: "Opening the archive",
  parsing_csv: "Reading activities",
  parsing_gps: "Reading GPS tracks",
  computing_stats: "Computing your Wrapped",
};

export function phaseMessage(
  phase: ImportPhase,
  current: number,
  total: number,
): string {
  const label = PHASE_LABEL[phase];
  if (phase === "parsing_gps" && total > 0) {
    return `${label} (${current}/${total})`;
  }
  return label;
}
