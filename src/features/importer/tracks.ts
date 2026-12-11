import { gunzipSync } from "fflate";
import { simplifyTrack } from "@/features/geography/simplify";
import type { GpsPoint } from "@/lib/schemas/activity";
import { parseFitTrack } from "./fit";

const TRACK_EPSILON_METERS = 15;

function attr(tag: string, name: string): string | undefined {
  const match = new RegExp(String.raw`\b${name}\s*=\s*["']([^"']*)["']`, "i").exec(tag);
  const value = match?.[1]?.trim();
  return value === undefined || value === "" ? undefined : value;
}

function elementText(block: string, name: string): string | undefined {
  const match = new RegExp(
    String.raw`<(?:[\w.-]+:)?${name}\b[^>]*>([^<]*)<\/(?:[\w.-]+:)?${name}>`,
    "i",
  ).exec(block);
  const value = match?.[1]?.trim();
  return value === undefined || value === "" ? undefined : value;
}

function finiteCoord(raw: string | undefined, max: number): number | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > max) {
    return undefined;
  }
  return value;
}

function pointFromParts(
  lat: number | undefined,
  lon: number | undefined,
  elevationRaw: string | undefined,
  timestamp: string | undefined,
): GpsPoint | undefined {
  if (lat === undefined || lon === undefined) {
    return undefined;
  }
  const point: GpsPoint = { lat, lon };
  if (elevationRaw !== undefined) {
    const elevation = Number(elevationRaw);
    if (Number.isFinite(elevation)) {
      point.elevationMeters = elevation;
    }
  }
  if (timestamp !== undefined) {
    point.timestamp = timestamp;
  }
  return point;
}

export function parseGpx(xml: string): GpsPoint[] {
  const pattern =
    /<(?:[\w.-]+:)?trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[\w.-]+:)?trkpt>)/gi;
  const points: GpsPoint[] = [];
  let found = false;
  for (const match of xml.matchAll(pattern)) {
    found = true;
    const open = match[1] ?? "";
    const point = pointFromParts(
      finiteCoord(attr(open, "lat"), 90),
      finiteCoord(attr(open, "lon"), 180),
      elementText(match[2] ?? "", "ele"),
      elementText(match[2] ?? "", "time"),
    );
    if (point !== undefined) {
      points.push(point);
    }
  }
  if (!found && /<(?:[\w.-]+:)?trkpt\b/i.test(xml)) {
    throw new Error("Unreadable GPX");
  }
  if (!found && !/<gpx\b/i.test(xml)) {
    throw new Error("Unreadable GPX");
  }
  return simplifyTrack(points, TRACK_EPSILON_METERS);
}

export function parseTcx(xml: string): GpsPoint[] {
  const pattern =
    /<(?:[\w.-]+:)?Trackpoint\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?Trackpoint>/gi;
  const points: GpsPoint[] = [];
  let found = false;
  for (const match of xml.matchAll(pattern)) {
    found = true;
    const block = match[1] ?? "";
    const point = pointFromParts(
      finiteCoord(elementText(block, "LatitudeDegrees"), 90),
      finiteCoord(elementText(block, "LongitudeDegrees"), 180),
      elementText(block, "AltitudeMeters"),
      elementText(block, "Time"),
    );
    if (point !== undefined) {
      points.push(point);
    }
  }
  if (!found && /<(?:[\w.-]+:)?Trackpoint\b/i.test(xml)) {
    throw new Error("Unreadable TCX");
  }
  if (!found && !/TrainingCenterDatabase/i.test(xml)) {
    throw new Error("Unreadable TCX");
  }
  return simplifyTrack(points, TRACK_EPSILON_METERS);
}

export function readGpsTrack(bytes: Uint8Array, filename: string): GpsPoint[] {
  const lowerName = filename.toLowerCase().replaceAll("\\", "/");
  const compressed = lowerName.endsWith(".gz");
  const payload = compressed ? gunzipSync(bytes) : bytes;
  const plainName = compressed ? lowerName.slice(0, -3) : lowerName;
  if (plainName.endsWith(".fit")) {
    return simplifyTrack(parseFitTrack(payload), TRACK_EPSILON_METERS);
  }
  const xml = new TextDecoder().decode(payload);
  if (plainName.endsWith(".gpx")) {
    return parseGpx(xml);
  }
  if (plainName.endsWith(".tcx")) {
    return parseTcx(xml);
  }
  throw new Error("Unsupported GPS file");
}
