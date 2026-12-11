import {
  boundsAreaKm2,
  boundsOf,
  centroid,
  compareText,
  connectedGroups,
  haversineKm,
  type GeoBounds,
  type LatLon,
} from "./geo";

const REGION_LINK_KM = 40;

type CardinalHeading = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

type RegionCore = {
  id: string;
  bounds: GeoBounds;
  center: LatLon;
  activityCount: number;
  activityIds: string[];
};

export type GeographyRegion = RegionCore & {
  distanceFromHomeKm: number;
  heading: CardinalHeading;
};

export type FarthestActivity = {
  activityId: string;
  distanceKm: number;
};

export type ClusteredActivities = {
  home: GeographyRegion;
  regions: GeographyRegion[];
  farthestActivity: FarthestActivity;
};

type LocatedActivity = {
  activityId: string;
  points: readonly LatLon[];
};

type Member = {
  activityId: string;
  centroid: LatLon;
  points: LatLon[];
};

function compareRegions(left: RegionCore, right: RegionCore): number {
  if (left.activityCount !== right.activityCount) {
    return right.activityCount - left.activityCount;
  }
  const areaLeft = boundsAreaKm2(left.bounds);
  const areaRight = boundsAreaKm2(right.bounds);
  if (areaLeft !== areaRight) {
    return areaLeft - areaRight;
  }
  return compareText(left.id, right.id);
}

function headingFrom(home: LatLon, center: LatLon): CardinalHeading {
  const lat = center.lat - home.lat;
  const lon = center.lon - home.lon;
  const absLat = Math.abs(lat);
  const absLon = Math.abs(lon);
  if (absLat >= absLon * 2) {
    return lat >= 0 ? "N" : "S";
  }
  if (absLon >= absLat * 2) {
    return lon >= 0 ? "E" : "W";
  }
  if (lat >= 0) {
    return lon >= 0 ? "NE" : "NW";
  }
  return lon >= 0 ? "SE" : "SW";
}

function withHomeMetrics(region: RegionCore, home: LatLon): GeographyRegion {
  return {
    ...region,
    distanceFromHomeKm: haversineKm(home, region.center),
    heading: headingFrom(home, region.center),
  };
}

function toRegion(members: readonly Member[]): RegionCore | undefined {
  const activityIds = members.map((member) => member.activityId).sort(compareText);
  const id = activityIds[0];
  const points = members.flatMap((member) => member.points);
  const bounds = boundsOf(points);
  const center = centroid(members.map((member) => member.centroid));
  if (id === undefined || bounds === undefined || center === undefined) {
    return undefined;
  }
  return {
    id,
    bounds,
    center,
    activityCount: members.length,
    activityIds,
  };
}

export function clusterActivities(
  activities: readonly LocatedActivity[],
): ClusteredActivities | undefined {
  const members: Member[] = [];
  for (const activity of activities) {
    if (activity.points.length === 0) {
      continue;
    }
    const center = centroid(activity.points);
    if (center === undefined) {
      continue;
    }
    members.push({
      activityId: activity.activityId,
      centroid: center,
      points: [...activity.points],
    });
  }
  if (members.length === 0) {
    return undefined;
  }

  const groups = connectedGroups(members.length, (left, right) => {
    const memberLeft = members[left];
    const memberRight = members[right];
    if (memberLeft === undefined || memberRight === undefined) {
      return false;
    }
    return haversineKm(memberLeft.centroid, memberRight.centroid) <= REGION_LINK_KM;
  });

  const regions: RegionCore[] = [];
  for (const group of groups) {
    const grouped: Member[] = [];
    for (const index of group) {
      const member = members[index];
      if (member !== undefined) {
        grouped.push(member);
      }
    }
    const region = toRegion(grouped);
    if (region !== undefined) {
      regions.push(region);
    }
  }
  regions.sort(compareRegions);
  const home = regions[0];
  if (home === undefined) {
    return undefined;
  }

  let farthestActivity: FarthestActivity | undefined;
  for (const member of members) {
    const distanceKm = haversineKm(home.center, member.centroid);
    if (
      farthestActivity === undefined ||
      distanceKm > farthestActivity.distanceKm ||
      (distanceKm === farthestActivity.distanceKm &&
        compareText(member.activityId, farthestActivity.activityId) < 0)
    ) {
      farthestActivity = { activityId: member.activityId, distanceKm };
    }
  }
  if (farthestActivity === undefined) {
    return undefined;
  }

  return {
    home: withHomeMetrics(home, home.center),
    regions: regions.slice(1).map((region) => withHomeMetrics(region, home.center)),
    farthestActivity,
  };
}
