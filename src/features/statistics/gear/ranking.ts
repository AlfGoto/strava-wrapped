import type { NormalizedActivity } from "@/lib/schemas/activity";
import type { GearRank, GearSummary } from "@/lib/types/wrapped";
import { sumDefined } from "../sum-defined";

function gearKind(
  name: string,
  gearTypes: Readonly<Record<string, "shoe" | "bike">> | undefined,
): GearRank["kind"] {
  if (gearTypes === undefined || !Object.hasOwn(gearTypes, name)) {
    return "gear";
  }
  return gearTypes[name];
}

function compareGear(a: GearRank, b: GearRank): number {
  const distanceA = a.distanceMeters ?? -1;
  const distanceB = b.distanceMeters ?? -1;
  if (distanceA !== distanceB) {
    return distanceB - distanceA;
  }
  if (a.activityCount !== b.activityCount) {
    return b.activityCount - a.activityCount;
  }
  if (a.name < b.name) {
    return -1;
  }
  if (a.name > b.name) {
    return 1;
  }
  return 0;
}

export function computeGearRanking(
  activities: readonly NormalizedActivity[],
  gearTypes?: Readonly<Record<string, "shoe" | "bike">>,
): GearSummary | undefined {
  const groups = new Map<string, NormalizedActivity[]>();
  for (const activity of activities) {
    const name = activity.gearName?.trim();
    if (name === undefined || name === "") {
      continue;
    }
    const group = groups.get(name);
    if (group === undefined) {
      groups.set(name, [activity]);
    } else {
      group.push(activity);
    }
  }
  if (groups.size === 0) {
    return undefined;
  }

  const ranking: GearRank[] = [];
  for (const [name, group] of groups) {
    ranking.push({
      name,
      kind: gearKind(name, gearTypes),
      activityCount: group.length,
      distanceMeters: sumDefined(group.map((activity) => activity.distanceMeters)),
      movingTimeSeconds: sumDefined(group.map((activity) => activity.movingTimeSeconds)),
    });
  }
  ranking.sort(compareGear);
  return { ranking };
}
