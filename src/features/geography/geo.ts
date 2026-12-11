export type LatLon = {
  lat: number;
  lon: number;
};

export type GeoBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

const EARTH_RADIUS_KM = 6371;

export function compareText(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function haversineKm(left: LatLon, right: LatLon): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDelta = toRadians(right.lat - left.lat);
  const lonDelta = toRadians(right.lon - left.lon);
  const latLeft = toRadians(left.lat);
  const latRight = toRadians(right.lat);
  const chord =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(latLeft) * Math.cos(latRight) * Math.sin(lonDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(chord)));
}

export function centroid(points: readonly LatLon[]): LatLon | undefined {
  if (points.length === 0) {
    return undefined;
  }
  let lat = 0;
  let lon = 0;
  for (const point of points) {
    lat += point.lat;
    lon += point.lon;
  }
  return { lat: lat / points.length, lon: lon / points.length };
}

export function boundsOf(points: readonly LatLon[]): GeoBounds | undefined {
  if (points.length === 0) {
    return undefined;
  }
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const point of points) {
    west = Math.min(west, point.lon);
    south = Math.min(south, point.lat);
    east = Math.max(east, point.lon);
    north = Math.max(north, point.lat);
  }
  return { west, south, east, north };
}

export function unionBounds(boundsList: readonly GeoBounds[]): GeoBounds | undefined {
  const first = boundsList[0];
  if (first === undefined) {
    return undefined;
  }
  let west = first.west;
  let south = first.south;
  let east = first.east;
  let north = first.north;
  for (const bounds of boundsList) {
    west = Math.min(west, bounds.west);
    south = Math.min(south, bounds.south);
    east = Math.max(east, bounds.east);
    north = Math.max(north, bounds.north);
  }
  return { west, south, east, north };
}

export function boundsAreaKm2(bounds: GeoBounds): number {
  const heightKm = haversineKm(
    { lat: bounds.south, lon: bounds.west },
    { lat: bounds.north, lon: bounds.west },
  );
  const widthKm = haversineKm(
    { lat: bounds.south, lon: bounds.west },
    { lat: bounds.south, lon: bounds.east },
  );
  return heightKm * widthKm;
}

export function trackLengthMeters(points: readonly LatLon[]): number {
  let totalKm = 0;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (previous === undefined || current === undefined) {
      continue;
    }
    totalKm += haversineKm(previous, current);
  }
  return totalKm * 1000;
}

export function connectedGroups(
  count: number,
  linked: (left: number, right: number) => boolean,
): number[][] {
  const parent = Array.from({ length: count }, (_, index) => index);

  function find(index: number): number {
    let root = index;
    while (true) {
      const next = parent[root];
      if (next === undefined || next === root) {
        return root;
      }
      root = next;
    }
  }

  for (let left = 0; left < count; left += 1) {
    for (let right = left + 1; right < count; right += 1) {
      if (!linked(left, right)) {
        continue;
      }
      const rootLeft = find(left);
      const rootRight = find(right);
      if (rootLeft === rootRight) {
        continue;
      }
      if (rootLeft < rootRight) {
        parent[rootRight] = rootLeft;
      } else {
        parent[rootLeft] = rootRight;
      }
    }
  }

  const groups = new Map<number, number[]>();
  for (let index = 0; index < count; index += 1) {
    const root = find(index);
    const existing = groups.get(root);
    if (existing === undefined) {
      groups.set(root, [index]);
    } else {
      existing.push(index);
    }
  }
  return [...groups.values()];
}
