import { SPORT_TYPES } from "@/lib/schemas/activity";
import type { SportBreakdown } from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { sumDefined } from "../sum-defined";

export function computeSportBreakdown(timed: TimedActivity[]): SportBreakdown[] {
  if (timed.length === 0) {
    return [];
  }

  const result: SportBreakdown[] = [];
  for (const sportType of SPORT_TYPES) {
    const group = timed.filter((item) => item.activity.sportType === sportType);
    if (group.length === 0) {
      continue;
    }
    result.push({
      sportType,
      activityCount: group.length,
      distanceMeters: sumDefined(group.map((item) => item.activity.distanceMeters)),
      movingTimeSeconds: sumDefined(
        group.map((item) => item.activity.movingTimeSeconds),
      ),
      elevationGainMeters: sumDefined(
        group.map((item) => item.activity.elevationGainMeters),
      ),
      sharePercent: (group.length / timed.length) * 100,
    });
  }

  result.sort((a, b) => {
    if (a.activityCount !== b.activityCount) {
      return b.activityCount - a.activityCount;
    }
    return SPORT_TYPES.indexOf(a.sportType) - SPORT_TYPES.indexOf(b.sportType);
  });

  return result;
}
