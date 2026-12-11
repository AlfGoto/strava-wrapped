import { parseArchive } from "@/features/importer/parse-archive";
import { phaseMessage, type ImportWorkerOutbound } from "@/features/importer/protocol";

addEventListener("message", (event: MessageEvent<{ type: "start"; bytes: ArrayBuffer }>) => {
  try {
    const result = parseArchive(new Uint8Array(event.data.bytes), (progress) => {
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
