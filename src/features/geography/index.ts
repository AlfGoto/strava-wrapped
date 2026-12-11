import type { NormalizedActivity } from "@/lib/schemas/activity";
import {
  clusterActivities,
  type FarthestActivity,
  type GeographyRegion,
} from "./clustering";
import { compareText, unionBounds, type GeoBounds, type LatLon } from "./geo";
import {
  detectSignatureRoute,
  type FavoritePlace,
  type SignatureRoute,
} from "./signature-route";
import { simplifyTrack } from "./simplify";

export type { FarthestActivity, GeographyRegion } from "./clustering";
export { haversineKm } from "./geo";
export type { GeoBounds, LatLon } from "./geo";
export type { FavoritePlace, SignatureRoute } from "./signature-route";

export type GeographyTrack = {
  activityId: string;
  points: LatLon[];
};

export type GeographySummary = {
  bounds: GeoBounds;
  home: GeographyRegion;
  regions: GeographyRegion[];
  regionCount: number;
  farthestActivity: FarthestActivity;
  signatureRoute?: SignatureRoute;
  favoritePlace: FavoritePlace;
  tracks: GeographyTrack[];
};

export function computeGeographySummary(
  activities: readonly NormalizedActivity[],
): GeographySummary | undefined {
  const located: {
    activityId: string;
    points: LatLon[];
    distanceMeters?: number;
  }[] = [];
  for (const activity of activities) {
    const track = activity.gpsTrack;
    if (track === undefined || track.length < 2) {
      continue;
    }
    located.push({
      activityId: activity.id,
      points: track.map((point) => ({ lat: point.lat, lon: point.lon })),
      distanceMeters: activity.distanceMeters,
    });
  }
  if (located.length === 0) {
    return undefined;
  }

  const clustered = clusterActivities(located);
  const signature = detectSignatureRoute(located);
  if (clustered === undefined || signature === undefined) {
    return undefined;
  }

  const bounds = unionBounds([
    clustered.home.bounds,
    ...clustered.regions.map((region) => region.bounds),
  ]);
  if (bounds === undefined) {
    return undefined;
  }

  const tracks = located
    .map((activity) => ({
      activityId: activity.activityId,
      points: simplifyTrack(activity.points, 15).map((point) => ({
        lat: point.lat,
        lon: point.lon,
      })),
    }))
    .sort((left, right) => compareText(left.activityId, right.activityId));

  return {
    bounds,
    home: clustered.home,
    regions: clustered.regions,
    regionCount: clustered.regions.length + 1,
    farthestActivity: clustered.farthestActivity,
    signatureRoute: signature.route,
    favoritePlace: signature.favoritePlace,
    tracks,
  };
}
