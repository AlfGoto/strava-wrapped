import type { LatLon } from "./geo";

function toLocalMeters(origin: LatLon, point: LatLon): { x: number; y: number } {
  const latRadians = (origin.lat * Math.PI) / 180;
  const metersPerDegreeLat = 111_320;
  const metersPerDegreeLon = 111_320 * Math.cos(latRadians);
  return {
    x: (point.lon - origin.lon) * metersPerDegreeLon,
    y: (point.lat - origin.lat) * metersPerDegreeLat,
  };
}

function perpendicularMeters(start: LatLon, end: LatLon, point: LatLon): number {
  const endLocal = toLocalMeters(start, end);
  const pointLocal = toLocalMeters(start, point);
  const length = Math.hypot(endLocal.x, endLocal.y);
  if (length === 0) {
    return Math.hypot(pointLocal.x, pointLocal.y);
  }
  const area = Math.abs(endLocal.x * pointLocal.y - endLocal.y * pointLocal.x);
  return area / length;
}

function markKept<T extends LatLon>(
  points: readonly T[],
  epsilonMeters: number,
  keep: boolean[],
  start: number,
  end: number,
): void {
  const startPoint = points[start];
  const endPoint = points[end];
  if (startPoint === undefined || endPoint === undefined) {
    return;
  }
  let maxDistance = 0;
  let maxIndex = start;
  for (let index = start + 1; index < end; index += 1) {
    const point = points[index];
    if (point === undefined) {
      continue;
    }
    const distance = perpendicularMeters(startPoint, endPoint, point);
    if (distance > maxDistance) {
      maxDistance = distance;
      maxIndex = index;
    }
  }
  if (maxDistance <= epsilonMeters || maxIndex === start) {
    return;
  }
  keep[maxIndex] = true;
  markKept(points, epsilonMeters, keep, start, maxIndex);
  markKept(points, epsilonMeters, keep, maxIndex, end);
}

export function simplifyTrack<T extends LatLon>(
  points: readonly T[],
  epsilonMeters: number,
): T[] {
  if (points.length < 3) {
    return [...points];
  }
  const keep = Array.from({ length: points.length }, () => false);
  keep[0] = true;
  keep[points.length - 1] = true;
  markKept(points, epsilonMeters, keep, 0, points.length - 1);
  const simplified: T[] = [];
  for (let index = 0; index < points.length; index += 1) {
    if (!keep[index]) {
      continue;
    }
    const point = points[index];
    if (point !== undefined) {
      simplified.push(point);
    }
  }
  return simplified;
}
