import { parseArchive } from "@/features/importer/parse-archive";
import { phaseMessage, type ImportWorkerOutbound } from "@/features/importer/protocol";

function isStart(value: unknown): value is { type: "start"; bytes: ArrayBuffer } {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (!("type" in value) || !("bytes" in value)) {
    return false;
  }
  return value.type === "start" && value.bytes instanceof ArrayBuffer;
}

addEventListener("message", (event: MessageEvent) => {
  const data: unknown = event.data;
  if (!isStart(data)) {
    const failure: ImportWorkerOutbound = {
      type: "error",
      message: "Import worker received an unexpected message.",
    };
    postMessage(failure);
    return;
  }

  try {
    const result = parseArchive(new Uint8Array(data.bytes), (progress) => {
      const update: ImportWorkerOutbound = {
        type: "progress",
        phase: progress.phase,
        percent: progress.percent,
        current: progress.current,
        total: progress.total,
        message: phaseMessage(progress.phase, progress.current, progress.total),
      };
      postMessage(update);
    });
    const done: ImportWorkerOutbound = {
      type: "done",
      summary: result.summary,
      warnings: result.warnings,
    };
    postMessage(done);
  } catch (error) {
    const failure: ImportWorkerOutbound = {
      type: "error",
      message: error instanceof Error ? error.message : "Import failed.",
    };
    postMessage(failure);
  }
});
