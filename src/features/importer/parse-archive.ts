import { unzipSync } from "fflate";
import { generateWrapped } from "@/features/statistics/generate-wrapped";
import type { NormalizedActivity } from "@/lib/schemas/activity";
import type { WrappedSummary } from "@/lib/types/wrapped";
import { readCommunity, readGearTypes } from "./archive-tables";
import { parseActivitiesCsv } from "./activities-csv";
import type { ImportPhase } from "./protocol";
import { readGpsTrack } from "./tracks";

export type ArchiveProgress = {
  phase: ImportPhase;
  percent: number;
  current: number;
  total: number;
};

export type ArchiveImport = {
  summary: WrappedSummary;
  warnings: number;
};

function collectFiles(unzipped: Record<string, Uint8Array>): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>();
  for (const [rawPath, bytes] of Object.entries(unzipped)) {
    const path = rawPath.replaceAll("\\", "/").replace(/^\/+/, "");
    if (path === "" || path.endsWith("/")) {
      continue;
    }
    const hidden = path.split("/").some((part) => part === "__MACOSX" || part.startsWith("."));
    if (hidden) {
      continue;
    }
    files.set(path, bytes);
  }

  const paths = [...files.keys()];
  const first = paths[0];
  if (first === undefined) {
    return files;
  }
  const slash = first.indexOf("/");
  if (slash <= 0) {
    return files;
  }
  const prefix = `${first.slice(0, slash)}/`;
  if (!paths.every((path) => path.startsWith(prefix))) {
    return files;
  }
  const stripped = new Map<string, Uint8Array>();
  for (const [path, bytes] of files) {
    stripped.set(path.slice(prefix.length), bytes);
  }
  return stripped;
}

function findActivitiesCsv(files: Map<string, Uint8Array>): Uint8Array | undefined {
  let best: { path: string; bytes: Uint8Array } | undefined;
  for (const [path, bytes] of files) {
    const lower = path.toLowerCase();
    if (lower !== "activities.csv" && !lower.endsWith("/activities.csv")) {
      continue;
    }
    if (best === undefined || path.length < best.path.length) {
      best = { path, bytes };
    }
  }
  return best?.bytes;
}

function findEntry(files: Map<string, Uint8Array>, filename: string): Uint8Array | undefined {
  const normalized = filename.replaceAll("\\", "/").replace(/^\/+/, "");
  const direct = files.get(normalized);
  if (direct !== undefined) {
    return direct;
  }
  const lower = normalized.toLowerCase();
  for (const [path, bytes] of files) {
    if (path.toLowerCase() === lower) {
      return bytes;
    }
  }
  const base = lower.slice(lower.lastIndexOf("/") + 1);
  for (const [path, bytes] of files) {
    const pathLower = path.toLowerCase();
    if (pathLower === base || pathLower.endsWith(`/${base}`)) {
      return bytes;
    }
  }
  return undefined;
}

export function parseArchive(
  bytes: Uint8Array,
  onProgress?: (progress: ArchiveProgress) => void,
): ArchiveImport {
  onProgress?.({ phase: "unzipping", percent: 2, current: 0, total: 1 });
  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(bytes, {
      filter: (file) => {
        const name = file.name.replaceAll("\\", "/");
        if (/(^|\/)media\//i.test(name)) {
          return false;
        }
        return (
          /(^|\/)(activities\.csv|shoes\.csv|bikes\.csv|reactions\.csv|comments\.csv)$/i.test(
            name,
          ) || /(^|\/)activities\//i.test(name)
        );
      },
    });
  } catch {
    throw new Error("This zip could not be opened. Use the Strava export archive.");
  }
  onProgress?.({ phase: "unzipping", percent: 10, current: 1, total: 1 });

  const files = collectFiles(unzipped);
  const csvBytes = findActivitiesCsv(files);
  if (csvBytes === undefined) {
    throw new Error("This archive has no activities.csv. Use the Strava bulk export zip.");
  }

  onProgress?.({ phase: "parsing_csv", percent: 14, current: 0, total: 1 });
  const parsed = parseActivitiesCsv(new TextDecoder().decode(csvBytes));
  if (parsed.activities.length === 0) {
    throw new Error("No activities could be read from activities.csv.");
  }
  onProgress?.({ phase: "parsing_csv", percent: 20, current: 1, total: 1 });

  const withFiles = parsed.activities.filter((item) => item.filename !== undefined);
  const activities: NormalizedActivity[] = [];
  let warnings = parsed.warnings;
  let gpsIndex = 0;
  for (const item of parsed.activities) {
    if (item.filename === undefined) {
      activities.push(item.activity);
      continue;
    }
    gpsIndex += 1;
    const percent = 20 + Math.round((gpsIndex / withFiles.length) * 70);
    onProgress?.({
      phase: "parsing_gps",
      percent,
      current: gpsIndex,
      total: withFiles.length,
    });
    const entry = findEntry(files, item.filename);
    if (entry === undefined) {
      warnings += 1;
      activities.push(item.activity);
      continue;
    }
    try {
      const track = readGpsTrack(entry, item.filename);
      activities.push(
        track.length > 0 ? { ...item.activity, gpsTrack: track } : item.activity,
      );
    } catch {
      warnings += 1;
      activities.push(item.activity);
    }
  }
  if (withFiles.length === 0) {
    onProgress?.({ phase: "parsing_gps", percent: 90, current: 0, total: 0 });
  }

  onProgress?.({ phase: "computing_stats", percent: 94, current: 0, total: 1 });
  const decoder = new TextDecoder();
  const shoesBytes = findEntry(files, "shoes.csv");
  const bikesBytes = findEntry(files, "bikes.csv");
  const reactionsBytes = findEntry(files, "reactions.csv");
  const commentsBytes = findEntry(files, "comments.csv");
  const summary = generateWrapped({
    activities,
    gearTypes: readGearTypes(
      shoesBytes === undefined ? undefined : decoder.decode(shoesBytes),
      bikesBytes === undefined ? undefined : decoder.decode(bikesBytes),
    ),
    community: readCommunity(
      reactionsBytes === undefined ? undefined : decoder.decode(reactionsBytes),
      commentsBytes === undefined ? undefined : decoder.decode(commentsBytes),
    ),
  });
  onProgress?.({ phase: "computing_stats", percent: 100, current: 1, total: 1 });
  return { summary, warnings };
}
