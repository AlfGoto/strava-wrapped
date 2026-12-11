import type { WrappedSummary } from "@/lib/types/wrapped";
import type { ImportPhase, ImportWorkerOutbound } from "./protocol";

export type ImportProgressEvent = {
  phase: ImportPhase;
  percent: number;
  current: number;
  total: number;
  message: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPhase(value: unknown): value is ImportPhase {
  return (
    value === "unzipping" ||
    value === "parsing_csv" ||
    value === "parsing_gps" ||
    value === "computing_stats"
  );
}

function isSummary(value: unknown): value is WrappedSummary {
  return isRecord(value) && isRecord(value.totals) && Array.isArray(value.sports);
}

function readOutbound(value: unknown): ImportWorkerOutbound | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  if (
    value.type === "progress" &&
    isPhase(value.phase) &&
    typeof value.percent === "number" &&
    typeof value.current === "number" &&
    typeof value.total === "number" &&
    typeof value.message === "string"
  ) {
    return {
      type: "progress",
      phase: value.phase,
      percent: value.percent,
      current: value.current,
      total: value.total,
      message: value.message,
    };
  }
  if (value.type === "done" && isSummary(value.summary) && typeof value.warnings === "number") {
    return { type: "done", summary: value.summary, warnings: value.warnings };
  }
  if (value.type === "error" && typeof value.message === "string") {
    return { type: "error", message: value.message };
  }
  return undefined;
}

export function runImportWorker(
  bytes: ArrayBuffer,
  handlers: {
    onProgress: (event: ImportProgressEvent) => void;
    onDone: (result: { summary: WrappedSummary; warnings: number }) => void;
    onError: (message: string) => void;
  },
): { cancel: () => void } {
  const worker = new Worker(new URL("../../workers/import-worker.ts", import.meta.url), {
    type: "module",
  });
  let settled = false;
  const finish = () => {
    if (settled) {
      return;
    }
    settled = true;
    worker.terminate();
  };

  worker.addEventListener("message", (event: MessageEvent) => {
    const message = readOutbound(event.data);
    if (message === undefined || settled) {
      return;
    }
    if (message.type === "progress") {
      handlers.onProgress(message);
      return;
    }
    finish();
    if (message.type === "done") {
      handlers.onDone({ summary: message.summary, warnings: message.warnings });
      return;
    }
    handlers.onError(message.message);
  });
  worker.addEventListener("error", () => {
    if (settled) {
      return;
    }
    finish();
    handlers.onError("Import failed while reading the archive.");
  });
  worker.postMessage({ type: "start", bytes }, [bytes]);

  return { cancel: finish };
}
