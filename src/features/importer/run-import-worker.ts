import type { WrappedSummary } from "@/lib/types/wrapped";
import type { ImportPhase, ImportWorkerOutbound } from "./protocol";

export type ImportProgressEvent = {
  phase: ImportPhase;
  percent: number;
  current: number;
  total: number;
  message: string;
};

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

  worker.addEventListener("message", (event: MessageEvent<ImportWorkerOutbound>) => {
    const message = event.data;
    if (settled) {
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
