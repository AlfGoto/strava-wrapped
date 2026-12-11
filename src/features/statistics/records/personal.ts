import { SPORT_TYPES, type SportType } from "@/lib/types/activity";
import type {
  DayRecord,
  MonthRecord,
  PersonalRecords,
  SportRecords,
} from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { maxDefinedRecord, sumDefined } from "../sum-defined";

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

  let mostActiveDay: DayRecord | undefined;
  for (const [dateKey, items] of dayMap) {
    const candidate: DayRecord = {
      dateKey,
      activityCount: items.length,
      distanceMeters: sumDefined(items.map((item) => item.activity.distanceMeters)),
    };
    if (
      mostActiveDay === undefined ||
      candidate.activityCount > mostActiveDay.activityCount ||
      (candidate.activityCount === mostActiveDay.activityCount &&
        candidate.dateKey < mostActiveDay.dateKey)
    ) {
      mostActiveDay = candidate;
    }
  }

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
  let biggestMonth = monthRecords[0];
  for (const record of monthRecords) {
    if (anyMonthDistance) {
      if (record.distanceMeters === undefined) {
        continue;
      }
      const current = biggestMonth.distanceMeters;
      if (
        current === undefined ||
        record.distanceMeters > current ||
        (record.distanceMeters === current &&
          (record.year < biggestMonth.year ||
            (record.year === biggestMonth.year &&
              record.month < biggestMonth.month)))
      ) {
        biggestMonth = record;
      }
    } else if (
      record.activityCount > biggestMonth.activityCount ||
      (record.activityCount === biggestMonth.activityCount &&
        (record.year < biggestMonth.year ||
          (record.year === biggestMonth.year && record.month < biggestMonth.month)))
    ) {
      biggestMonth = record;
    }
  }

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
  return {
    sportType,
    longestDistance: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: item.activity.distanceMeters,
      })),
    ),
    fastestAverageSpeed: maxDefinedRecord(
      group.map((item) => ({
        activityId: item.activity.id,
        value: effectiveAverageSpeedMps(
          item.activity.distanceMeters,
          item.activity.movingTimeSeconds,
          item.activity.averageSpeedMps,
        ),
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
