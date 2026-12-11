import { compareText, haversineKm, trackLengthMeters, type LatLon } from "./geo";
import { simplifyTrack } from "./simplify";

const SAMPLE_COUNT = 16;
const ROUTE_MEAN_KM = 0.45;
const LENGTH_RATIO_MAX = 1.75;
const HOTSPOT_CELL_DEGREES = 0.002;

export type RoutedActivity = {
  activityId: string;
  points: readonly LatLon[];
  distanceMeters?: number;
};

export type SignatureRoute = {
  activityIds: string[];
  passCount: number;
  typicalDistanceMeters: number;
  points: LatLon[];
};

export type FavoritePlace = {
  lat: number;
  lon: number;
  passCount: number;
};

export type SignatureDetection = {
  route: SignatureRoute;
  favoritePlace: FavoritePlace;
};

function resample(points: readonly LatLon[], count: number): LatLon[] {
  const first = points[0];
  if (first === undefined || count < 1) {
    return [];
  }
  if (points.length === 1 || count === 1) {
    return Array.from({ length: count }, () => ({ lat: first.lat, lon: first.lon }));
  }
  const cumulative: number[] = [0];
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const soFar = cumulative[index - 1];
    if (previous === undefined || current === undefined || soFar === undefined) {
      continue;
    }
    cumulative.push(soFar + haversineKm(previous, current));
  }
  const total = cumulative[cumulative.length - 1] ?? 0;
  if (total === 0) {
    return Array.from({ length: count }, () => ({ lat: first.lat, lon: first.lon }));
  }
  const samples: LatLon[] = [];
  let cursor = 1;
  for (let sample = 0; sample < count; sample += 1) {
    const target = (total * sample) / (count - 1);
    while (cursor < cumulative.length - 1) {
      const nextDistance = cumulative[cursor];
      if (nextDistance === undefined || nextDistance >= target) {
        break;
      }
      cursor += 1;
    }
    const endIndex = cursor;
    const startIndex = endIndex - 1;
    const startPoint = points[startIndex];
    const endPoint = points[endIndex];
    const startDistance = cumulative[startIndex];
    const endDistance = cumulative[endIndex];
    if (
      startPoint === undefined ||
      endPoint === undefined ||
      startDistance === undefined ||
      endDistance === undefined ||
      endDistance === startDistance
    ) {
      samples.push({ lat: first.lat, lon: first.lon });
      continue;
    }
    const t = (target - startDistance) / (endDistance - startDistance);
    samples.push({
      lat: startPoint.lat + (endPoint.lat - startPoint.lat) * t,
      lon: startPoint.lon + (endPoint.lon - startPoint.lon) * t,
    });
  }
  return samples;
}

function meanDistanceKm(left: readonly LatLon[], right: readonly LatLon[]): number {
  if (left.length === 0 || left.length !== right.length) {
    return Infinity;
  }
  let total = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftPoint = left[index];
    const rightPoint = right[index];
    if (leftPoint === undefined || rightPoint === undefined) {
      return Infinity;
    }
    total += haversineKm(leftPoint, rightPoint);
  }
  return total / left.length;
}

function reversed(points: readonly LatLon[]): LatLon[] {
  const result: LatLon[] = [];
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    if (point !== undefined) {
      result.push(point);
    }
  }
  return result;
}

function lengthRatio(leftMeters: number, rightMeters: number): number {
  const short = Math.min(leftMeters, rightMeters);
  const long = Math.max(leftMeters, rightMeters);
  if (short === 0) {
    return long === 0 ? 1 : Infinity;
  }
  return long / short;
}

function routesMatch(left: readonly LatLon[], right: readonly LatLon[]): boolean {
  if (left.length < 2 || right.length < 2) {
    return false;
  }
  const leftShape = resample(left, SAMPLE_COUNT);
  const rightShape = resample(right, SAMPLE_COUNT);
  const forward = meanDistanceKm(leftShape, rightShape);
  const backward = meanDistanceKm(leftShape, resample(reversed(right), SAMPLE_COUNT));
  const shapeDistance = Math.min(forward, backward);
  const ratio = lengthRatio(trackLengthMeters(left), trackLengthMeters(right));
  return shapeDistance <= ROUTE_MEAN_KM && ratio <= LENGTH_RATIO_MAX;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid];
  if (upper === undefined) {
    return 0;
  }
  if (sorted.length % 2 === 1) {
    return upper;
  }
  const lower = sorted[mid - 1];
  if (lower === undefined) {
    return upper;
  }
  return (lower + upper) / 2;
}

function routeScore(candidate: RoutedActivity, group: readonly RoutedActivity[]): number {
  const shape = resample(candidate.points, SAMPLE_COUNT);
  let score = 0;
  for (const member of group) {
    const forward = meanDistanceKm(shape, resample(member.points, SAMPLE_COUNT));
    const backward = meanDistanceKm(
      shape,
      resample(reversed(member.points), SAMPLE_COUNT),
    );
    score += Math.min(forward, backward);
  }
  return score;
}

function medoid(group: readonly RoutedActivity[]): RoutedActivity | undefined {
  let best: RoutedActivity | undefined;
  let bestScore = Infinity;
  for (const candidate of group) {
    const score = routeScore(candidate, group);
    if (
      best === undefined ||
      score < bestScore ||
      (score === bestScore && compareText(candidate.activityId, best.activityId) < 0)
    ) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

function typicalDistanceMeters(group: readonly RoutedActivity[]): number {
  let allDeclared = true;
  const declared: number[] = [];
  const geometric: number[] = [];
  for (const member of group) {
    geometric.push(trackLengthMeters(member.points));
    if (member.distanceMeters === undefined) {
      allDeclared = false;
    } else {
      declared.push(member.distanceMeters);
    }
  }
  if (allDeclared && declared.length === group.length) {
    return median(declared);
  }
  return median(geometric);
}

type HotspotCell = {
  latKey: number;
  lonKey: number;
  activityIds: string[];
  latSum: number;
  lonSum: number;
  pointCount: number;
};

function isBetterCell(candidate: HotspotCell, current: HotspotCell): boolean {
  if (candidate.activityIds.length !== current.activityIds.length) {
    return candidate.activityIds.length > current.activityIds.length;
  }
  if (candidate.pointCount !== current.pointCount) {
    return candidate.pointCount > current.pointCount;
  }
  if (candidate.latKey !== current.latKey) {
    return candidate.latKey < current.latKey;
  }
  return candidate.lonKey < current.lonKey;
}

function favoritePlace(activities: readonly RoutedActivity[]): FavoritePlace | undefined {
  const cells = new Map<string, HotspotCell>();
  for (const activity of activities) {
    const seen = new Set<string>();
    for (const point of activity.points) {
      const latKey = Math.round(point.lat / HOTSPOT_CELL_DEGREES);
      const lonKey = Math.round(point.lon / HOTSPOT_CELL_DEGREES);
      const key = `${latKey}:${lonKey}`;
      const existing = cells.get(key);
      if (existing === undefined) {
        cells.set(key, {
          latKey,
          lonKey,
          activityIds: [activity.activityId],
          latSum: point.lat,
          lonSum: point.lon,
          pointCount: 1,
        });
        seen.add(key);
        continue;
      }
      existing.latSum += point.lat;
      existing.lonSum += point.lon;
      existing.pointCount += 1;
      if (!seen.has(key)) {
        existing.activityIds.push(activity.activityId);
        seen.add(key);
      }
    }
  }
  let winner: HotspotCell | undefined;
  for (const cell of cells.values()) {
    if (winner === undefined || isBetterCell(cell, winner)) {
      winner = cell;
    }
  }
  if (winner === undefined || winner.pointCount === 0) {
    return undefined;
  }
  return {
    lat: winner.latSum / winner.pointCount,
    lon: winner.lonSum / winner.pointCount,
    passCount: winner.activityIds.length,
  };
}

export function detectSignatureRoute(
  activities: readonly RoutedActivity[],
): SignatureDetection | undefined {
  const routed = activities.filter((activity) => activity.points.length >= 2);
  if (routed.length === 0) {
    return undefined;
  }
  const ordered = [...routed].sort((left, right) =>
    compareText(left.activityId, right.activityId),
  );
  const groups: RoutedActivity[][] = [];
  for (const activity of ordered) {
    let placed = false;
    for (const group of groups) {
      let matches = true;
      for (const member of group) {
        if (!routesMatch(activity.points, member.points)) {
          matches = false;
          break;
        }
      }
      if (matches) {
        group.push(activity);
        placed = true;
        break;
      }
    }
    if (!placed) {
      groups.push([activity]);
    }
  }
  groups.sort((left, right) => {
    if (left.length !== right.length) {
      return right.length - left.length;
    }
    return compareText(left[0]?.activityId ?? "", right[0]?.activityId ?? "");
  });
  const best = groups[0];
  const representative = best === undefined ? undefined : medoid(best);
  const place = favoritePlace(routed);
  if (best === undefined || representative === undefined || place === undefined) {
    return undefined;
  }
  const points = simplifyTrack(representative.points, 12).map((point) => ({
    lat: point.lat,
    lon: point.lon,
  }));
  return {
    route: {
      activityIds: best.map((activity) => activity.activityId).sort(compareText),
      passCount: best.length,
      typicalDistanceMeters: typicalDistanceMeters(best),
      points,
    },
    favoritePlace: place,
  };
}
