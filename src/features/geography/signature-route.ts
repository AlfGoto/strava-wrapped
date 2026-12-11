import {
  centroid,
  compareText,
  haversineKm,
  trackLengthMeters,
  type LatLon,
} from "./geo";
import { simplifyTrack } from "./simplify";

const SAMPLE_COUNT = 16;
const ROUTE_MEAN_KM = 0.45;
const LENGTH_RATIO_MAX = 1.75;
const PREFILTER_CENTROID_KM = 3;
const PREFILTER_ENDPOINT_KM = 2;
const HOTSPOT_CELL_DEGREES = 0.002;
const SHAPE_EPSILON_METERS = 12;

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
  route?: SignatureRoute;
  favoritePlace: FavoritePlace;
};

type CachedRoute = {
  activityId: string;
  points: readonly LatLon[];
  distanceMeters?: number;
  lengthMeters: number;
  centroid: LatLon;
  start: LatLon;
  end: LatLon;
  forward: LatLon[];
  backward: LatLon[];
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

function cacheRoute(activity: RoutedActivity): CachedRoute | undefined {
  const start = activity.points[0];
  const end = activity.points[activity.points.length - 1];
  if (start === undefined || end === undefined || activity.points.length < 2) {
    return undefined;
  }
  const simplified = simplifyTrack(activity.points, SHAPE_EPSILON_METERS);
  const center = centroid(simplified);
  if (simplified.length < 2 || center === undefined) {
    return undefined;
  }
  return {
    activityId: activity.activityId,
    points: activity.points,
    distanceMeters: activity.distanceMeters,
    lengthMeters: trackLengthMeters(simplified),
    centroid: center,
    start,
    end,
    forward: resample(simplified, SAMPLE_COUNT),
    backward: resample(reversed(simplified), SAMPLE_COUNT),
  };
}

function cheapMatch(left: CachedRoute, right: CachedRoute): boolean {
  if (lengthRatio(left.lengthMeters, right.lengthMeters) > LENGTH_RATIO_MAX) {
    return false;
  }
  if (haversineKm(left.centroid, right.centroid) <= PREFILTER_CENTROID_KM) {
    return true;
  }
  const sameWay =
    haversineKm(left.start, right.start) <= PREFILTER_ENDPOINT_KM &&
    haversineKm(left.end, right.end) <= PREFILTER_ENDPOINT_KM;
  const reverseWay =
    haversineKm(left.start, right.end) <= PREFILTER_ENDPOINT_KM &&
    haversineKm(left.end, right.start) <= PREFILTER_ENDPOINT_KM;
  return sameWay || reverseWay;
}

function routesMatch(left: CachedRoute, right: CachedRoute): boolean {
  if (left.forward.length < 2 || right.forward.length < 2 || !cheapMatch(left, right)) {
    return false;
  }
  const shapeDistance = Math.min(
    meanDistanceKm(left.forward, right.forward),
    meanDistanceKm(left.forward, right.backward),
  );
  return shapeDistance <= ROUTE_MEAN_KM && lengthRatio(left.lengthMeters, right.lengthMeters) <= LENGTH_RATIO_MAX;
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

function routeScore(candidate: CachedRoute, group: readonly CachedRoute[]): number {
  let score = 0;
  for (const member of group) {
    score += Math.min(
      meanDistanceKm(candidate.forward, member.forward),
      meanDistanceKm(candidate.forward, member.backward),
    );
  }
  return score;
}

function medoid(group: readonly CachedRoute[]): CachedRoute | undefined {
  let best: CachedRoute | undefined;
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

function typicalDistanceMeters(group: readonly CachedRoute[]): number {
  let allDeclared = true;
  const declared: number[] = [];
  const geometric: number[] = [];
  for (const member of group) {
    geometric.push(member.lengthMeters);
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

function favoritePlace(activities: readonly CachedRoute[]): FavoritePlace | undefined {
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
  const cached: CachedRoute[] = [];
  for (const activity of activities) {
    const shape = cacheRoute(activity);
    if (shape !== undefined) {
      cached.push(shape);
    }
  }
  if (cached.length === 0) {
    return undefined;
  }
  const ordered = [...cached].sort((left, right) =>
    compareText(left.activityId, right.activityId),
  );
  const groups: CachedRoute[][] = [];
  for (const activity of ordered) {
    let placed = false;
    for (const group of groups) {
      let matches = true;
      for (const member of group) {
        if (!routesMatch(activity, member)) {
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
  const place = favoritePlace(ordered);
  if (place === undefined) {
    return undefined;
  }
  const best = groups[0];
  if (best === undefined || best.length < 2) {
    return { favoritePlace: place };
  }
  const representative = medoid(best);
  if (representative === undefined) {
    return { favoritePlace: place };
  }
  const points = simplifyTrack(representative.points, SHAPE_EPSILON_METERS).map((point) => ({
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
