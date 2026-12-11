import type { YearlyEvolution, YearVolume } from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { maxBy, sumDefined } from "../sum-defined";

export function computeYearlyEvolution(timed: TimedActivity[]): YearlyEvolution {
  if (timed.length === 0) {
    return { years: [] };
  }

  const grouped = new Map<number, TimedActivity[]>();
  for (const item of timed) {
    const existing = grouped.get(item.local.year);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(item.local.year, [item]);
    }
  }

  const years: YearVolume[] = [];
  const firstYear = timed[0].local.year;
  const lastYear = timed[timed.length - 1].local.year;
  for (let year = firstYear; year <= lastYear; year += 1) {
    const group = grouped.get(year);
    const activities = group ?? [];
    years.push({
      year,
      activityCount: activities.length,
      distanceMeters: sumDefined(
        activities.map((item) => item.activity.distanceMeters),
      ),
      movingTimeSeconds: sumDefined(
        activities.map((item) => item.activity.movingTimeSeconds),
      ),
    });
  }

  const biggestYear = maxBy(years, (candidate, current) => {
    if (candidate.activityCount !== current.activityCount) {
      return candidate.activityCount > current.activityCount;
    }
    const candidateDistance = candidate.distanceMeters ?? Number.NEGATIVE_INFINITY;
    const currentDistance = current.distanceMeters ?? Number.NEGATIVE_INFINITY;
    if (candidateDistance !== currentDistance) {
      return candidateDistance > currentDistance;
    }
    return candidate.year < current.year;
  });

  return { years, biggestYear };
}
