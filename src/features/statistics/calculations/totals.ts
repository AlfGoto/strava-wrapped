import type { AllTimeTotals } from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { sumDefined } from "../sum-defined";

export function computeTotals(timed: TimedActivity[]): AllTimeTotals {
  if (timed.length === 0) {
    return {
      activityCount: 0,
      distinctActiveDays: 0,
      distinctSports: 0,
    };
  }

  const dateKeys = new Set<string>();
  const sports = new Set<string>();
  for (const item of timed) {
    dateKeys.add(item.local.dateKey);
    sports.add(item.activity.sportType);
  }

  const first = timed[0];
  const last = timed[timed.length - 1];

  return {
    activityCount: timed.length,
    distanceMeters: sumDefined(timed.map((item) => item.activity.distanceMeters)),
    movingTimeSeconds: sumDefined(
      timed.map((item) => item.activity.movingTimeSeconds),
    ),
    elevationGainMeters: sumDefined(
      timed.map((item) => item.activity.elevationGainMeters),
    ),
    distinctActiveDays: dateKeys.size,
    distinctSports: sports.size,
    firstActivityStartDate: first.activity.startDate,
    lastActivityStartDate: last.activity.startDate,
    firstLocalDateKey: first.local.dateKey,
    lastLocalDateKey: last.local.dateKey,
  };
}
