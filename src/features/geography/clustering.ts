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

export type GeographyRegion = {
  id: string;
  bounds: GeoBounds;
  center: LatLon;
  activityCount: number;
  activityIds: string[];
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

function compareRegions(left: GeographyRegion, right: GeographyRegion): number {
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

function toRegion(members: readonly Member[]): GeographyRegion | undefined {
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

  const regions: GeographyRegion[] = [];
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
    home,
    regions: regions.slice(1),
    farthestActivity,
  };
}
