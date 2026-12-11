import {
  SPORT_TYPES,
  type NormalizedActivity,
  type SportType,
} from "@/lib/schemas/activity";
import type {
  DayRecord,
  MonthRecord,
  PersonalRecords,
  SportRecords,
} from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { maxBy, maxDefinedRecord, sumDefined } from "../sum-defined";

export function effectiveAverageSpeedMps(
  distanceMeters: number | undefined,
  movingTimeSeconds: number | undefined,
  averageSpeedMps: number | undefined,
): number | undefined {
  if (averageSpeedMps !== undefined) {
    return averageSpeedMps;
  }
  if (
    distanceMeters !== undefined &&
    movingTimeSeconds !== undefined &&
    movingTimeSeconds > 0
  ) {
    return distanceMeters / movingTimeSeconds;
  }
  return undefined;
}

export function qualifiesForSpeedSample(activity: NormalizedActivity): boolean {
  if (
    activity.movingTimeSeconds === undefined ||
    activity.distanceMeters === undefined
  ) {
    return false;
  }
  if (activity.movingTimeSeconds < 60) {
    return false;
  }
  const minDistance = activity.sportType === "swimming" ? 200 : 500;
  return activity.distanceMeters >= minDistance;
}

export function computeRecords(timed: TimedActivity[]): PersonalRecords {
  if (timed.length === 0) {
    return { bySport: [] };
  }

  const dayMap = new Map<string, TimedActivity[]>();
  const monthMap = new Map<string, TimedActivity[]>();
  for (const item of timed) {
    const dayList = dayMap.get(item.local.dateKey);
    if (dayList) {
      dayList.push(item);
    } else {
      dayMap.set(item.local.dateKey, [item]);
    }
    const monthKey = `${item.local.year}-${item.local.month}`;
    const monthList = monthMap.get(monthKey);
    if (monthList) {
      monthList.push(item);
    } else {
      monthMap.set(monthKey, [item]);
    }
  }

  const dayRecords: DayRecord[] = [];
  for (const [dateKey, items] of dayMap) {
    dayRecords.push({
      dateKey,
      activityCount: items.length,
      distanceMeters: sumDefined(items.map((item) => item.activity.distanceMeters)),
    });
  }
  const mostActiveDay = maxBy(
    dayRecords,
    (candidate, current) =>
      candidate.activityCount > current.activityCount ||
      (candidate.activityCount === current.activityCount &&
        candidate.dateKey < current.dateKey),
  );

  const monthRecords: MonthRecord[] = [];
  for (const [monthKey, items] of monthMap) {
    const [yearText, monthText] = monthKey.split("-");
    monthRecords.push({
      year: Number(yearText),
      month: Number(monthText),
      activityCount: items.length,
      distanceMeters: sumDefined(items.map((item) => item.activity.distanceMeters)),
      elevationGainMeters: sumDefined(
        items.map((item) => item.activity.elevationGainMeters),
      ),
    });
  }
  monthRecords.sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month,
  );

  const anyMonthDistance = monthRecords.some(
    (record) => record.distanceMeters !== undefined,
  );
  const biggestMonth = maxBy(monthRecords, (candidate, current) => {
    if (anyMonthDistance) {
      if (candidate.distanceMeters === undefined) {
        return false;
      }
      if (current.distanceMeters === undefined) {
        return true;
      }
      if (candidate.distanceMeters !== current.distanceMeters) {
        return candidate.distanceMeters > current.distanceMeters;
      }
    } else if (candidate.activityCount !== current.activityCount) {
      return candidate.activityCount > current.activityCount;
    }
    return (
      candidate.year < current.year ||
      (candidate.year === current.year && candidate.month < current.month)
    );
  });

  const longestDuration = maxDefinedRecord(
    timed.map((item) => ({
      activityId: item.activity.id,
      value: item.activity.movingTimeSeconds,
    })),
  );
  const biggestElevationGain = maxDefinedRecord(
    timed.map((item) => ({
      activityId: item.activity.id,
      value: item.activity.elevationGainMeters,
    })),
  );

  const bySport: SportRecords[] = [];
  for (const sportType of SPORT_TYPES) {
    const group = timed.filter((item) => item.activity.sportType === sportType);
    if (group.length === 0) {
      continue;
    }
    bySport.push(recordsForSport(sportType, group));
  }

  return {
    mostActiveDay,
    biggestMonth,
    longestDuration,
    biggestElevationGain,
    bySport,
  };
}

function recordsForSport(
  sportType: SportType,
  group: TimedActivity[],
): SportRecords {
  const skipDistanceAndSpeed = sportType === "other";
  return {
    sportType,
    longestDistance: skipDistanceAndSpeed
      ? undefined
      : maxDefinedRecord(
          group.map((item) => ({
            activityId: item.activity.id,
            value: item.activity.distanceMeters,
          })),
        ),
    fastestAverageSpeed: skipDistanceAndSpeed
      ? undefined
      : maxDefinedRecord(
          group.map((item) => ({
            activityId: item.activity.id,
            value: qualifiesForSpeedSample(item.activity)
              ? effectiveAverageSpeedMps(
                  item.activity.distanceMeters,
                  item.activity.movingTimeSeconds,
                  item.activity.averageSpeedMps,
                )
              : undefined,
          })),
        ),
    longestMovingTime: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: item.activity.movingTimeSeconds,
      })),
    ),
    biggestElevationGain: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: item.activity.elevationGainMeters,
      })),
    ),
    highestAveragePower: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: item.activity.averagePowerWatts,
      })),
    ),
    highestAverageHeartRate: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: item.activity.averageHeartRate,
      })),
    ),
  };
}
