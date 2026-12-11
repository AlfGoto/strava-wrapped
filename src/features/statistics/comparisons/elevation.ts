import type { ElevationComparisons, MonthElevation } from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { maxDefinedRecord, sumDefined } from "../sum-defined";

export const FAMOUS_PEAKS = [
  { name: "Eiffel Tower", heightMeters: 330 },
  { name: "Empire State Building", heightMeters: 381 },
  { name: "Mont Blanc", heightMeters: 4808 },
  { name: "Everest", heightMeters: 8849 },
];

export function computeElevationComparisons(
  timed: TimedActivity[],
): ElevationComparisons {
  if (timed.length === 0) {
    return {
      monthlyElevation: [],
      peakEquivalents: [],
    };
  }

  const totalElevationGainMeters = sumDefined(
    timed.map((item) => item.activity.elevationGainMeters),
  );

  const biggestClimb = maxDefinedRecord(
    timed.map((item) => ({
      activityId: item.activity.id,
      value: item.activity.elevationGainMeters,
    })),
  );

  let elevationSampleCount = 0;
  for (const item of timed) {
    if (item.activity.elevationGainMeters !== undefined) {
      elevationSampleCount += 1;
    }
  }
  const averageElevationGainMeters =
    totalElevationGainMeters !== undefined && elevationSampleCount > 0
      ? totalElevationGainMeters / elevationSampleCount
      : undefined;

  const first = timed[0].local;
  const last = timed[timed.length - 1].local;
  const monthSums = new Map<string, number | undefined>();
  for (const item of timed) {
    const key = `${item.local.year}-${item.local.month}`;
    if (!monthSums.has(key)) {
      monthSums.set(key, undefined);
    }
    const current = monthSums.get(key);
    if (item.activity.elevationGainMeters !== undefined) {
      monthSums.set(
        key,
        current === undefined
          ? item.activity.elevationGainMeters
          : current + item.activity.elevationGainMeters,
      );
    }
  }

  const monthlyElevation: MonthElevation[] = [];
  let year = first.year;
  let month = first.month;
  while (year < last.year || (year === last.year && month <= last.month)) {
    monthlyElevation.push({
      year,
      month,
      elevationGainMeters: monthSums.get(`${year}-${month}`),
    });
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }

  const peakEquivalents =
    totalElevationGainMeters === undefined
      ? []
      : FAMOUS_PEAKS.map((peak) => ({
          name: peak.name,
          heightMeters: peak.heightMeters,
          times: totalElevationGainMeters / peak.heightMeters,
        }));

  return {
    totalElevationGainMeters,
    biggestClimb,
    averageElevationGainMeters,
    monthlyElevation,
    peakEquivalents,
  };
}
