export type MapLineTone = "heat" | "halo" | "dim" | "hot";

const STOPS: readonly number[] = [10, 13, 16, 18];

const WEIGHT: Record<MapLineTone, readonly number[]> = {
  heat: [2.8, 1.8, 1.1, 0.75],
  halo: [6.0, 3.9, 2.4, 1.65],
  dim: [1.5, 0.95, 0.6, 0.4],
  hot: [3.6, 2.35, 1.45, 1.0],
};

export function lineWeightForZoom(tone: MapLineTone, zoom: number): number {
  const weights = WEIGHT[tone];
  if (!Number.isFinite(zoom) || zoom <= STOPS[0]) {
    return weights[0];
  }
  if (zoom >= STOPS[3]) {
    return weights[3];
  }
  let end = 1;
  while (end < STOPS.length && STOPS[end] < zoom) {
    end += 1;
  }
  const start = end - 1;
  const t = (zoom - STOPS[start]) / (STOPS[end] - STOPS[start]);
  return weights[start] + (weights[end] - weights[start]) * t;
}
