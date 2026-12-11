import type {
  CalendarRhythm,
  HourCount,
  MonthCount,
  SeasonCount,
  TimeOfDayProfile,
  WeekdayCount,
} from "@/lib/types/wrapped";
import {
  diffDays,
  seasonOf,
  weekdayLabel,
  weekStartDateKey,
  type TimedActivity,
} from "../local-time";
import { maxBy } from "../sum-defined";

function timeOfDayBucket(hour: number): Exclude<TimeOfDayProfile, "mixed"> {
  if (hour >= 5 && hour < 10) return "early-bird";
  if (hour >= 10 && hour < 17) return "midday";
  if (hour >= 17 && hour < 22) return "evening";
  return "night-owl";
}

export function computeCalendar(timed: TimedActivity[]): CalendarRhythm {
  if (timed.length === 0) {
    return {
      monthlyDistribution: [],
      weekdayDistribution: [],
      hourDistribution: [],
      longestStreakDays: 0,
      seasonalDistribution: [
        { season: "winter", activityCount: 0 },
        { season: "spring", activityCount: 0 },
        { season: "summer", activityCount: 0 },
        { season: "fall", activityCount: 0 },
      ],
      favoriteSeason: undefined,
    };
  }

  const monthCounts = new Map<string, MonthCount>();
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const hourCounts = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ];
  const seasonCounts = { winter: 0, spring: 0, summer: 0, fall: 0 };
  const weekCounts = new Map<string, number>();
  const uniqueDays = new Set<string>();

  for (const item of timed) {
    const monthKey = `${item.local.year}-${item.local.month}`;
    const existingMonth = monthCounts.get(monthKey);
    if (existingMonth) {
      existingMonth.activityCount += 1;
    } else {
      monthCounts.set(monthKey, {
        year: item.local.year,
        month: item.local.month,
        activityCount: 1,
      });
    }

    weekdayCounts[item.local.isoWeekday - 1] += 1;
    hourCounts[item.local.hour] += 1;
    seasonCounts[seasonOf(item.local.month)] += 1;
    uniqueDays.add(item.local.dateKey);

    const weekKey = weekStartDateKey(item.local);
    const weekCount = weekCounts.get(weekKey);
    weekCounts.set(weekKey, weekCount === undefined ? 1 : weekCount + 1);
  }

  const first = timed[0].local;
  const last = timed[timed.length - 1].local;
  const monthlyDistribution: MonthCount[] = [];
  let year = first.year;
  let month = first.month;
  while (year < last.year || (year === last.year && month <= last.month)) {
    const counted = monthCounts.get(`${year}-${month}`);
    monthlyDistribution.push({
      year,
      month,
      activityCount: counted ? counted.activityCount : 0,
    });
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }

  const mostActiveMonth = maxBy(
    monthlyDistribution,
    (candidate, current) =>
      candidate.activityCount > current.activityCount ||
      (candidate.activityCount === current.activityCount &&
        (candidate.year < current.year ||
          (candidate.year === current.year && candidate.month < current.month))),
  );

  const weekdayDistribution: WeekdayCount[] = [];
  for (let isoWeekday = 1; isoWeekday <= 7; isoWeekday += 1) {
    weekdayDistribution.push({
      isoWeekday,
      label: weekdayLabel(isoWeekday),
      activityCount: weekdayCounts[isoWeekday - 1],
    });
  }

  const favoriteWeekday = maxBy(
    weekdayDistribution,
    (candidate, current) =>
      candidate.activityCount > current.activityCount ||
      (candidate.activityCount === current.activityCount &&
        candidate.isoWeekday < current.isoWeekday),
  );

  const hourDistribution: HourCount[] = [];
  for (let hour = 0; hour < 24; hour += 1) {
    hourDistribution.push({ hour, activityCount: hourCounts[hour] });
  }

  const favoriteHour = maxBy(
    hourDistribution,
    (candidate, current) =>
      candidate.activityCount > current.activityCount ||
      (candidate.activityCount === current.activityCount &&
        candidate.hour < current.hour),
  );

  const bucketCounts = {
    "early-bird": 0,
    midday: 0,
    evening: 0,
    "night-owl": 0,
  };
  for (const item of timed) {
    bucketCounts[timeOfDayBucket(item.local.hour)] += 1;
  }
  const bucketOrder: Exclude<TimeOfDayProfile, "mixed">[] = [
    "early-bird",
    "midday",
    "evening",
    "night-owl",
  ];
  let topBucket = bucketOrder[0];
  let topCount = bucketCounts[topBucket];
  let tie = false;
  for (let i = 1; i < bucketOrder.length; i += 1) {
    const bucket = bucketOrder[i];
    if (bucketCounts[bucket] > topCount) {
      topBucket = bucket;
      topCount = bucketCounts[bucket];
      tie = false;
    } else if (bucketCounts[bucket] === topCount) {
      tie = true;
    }
  }
  const timeOfDayProfile: TimeOfDayProfile = tie ? "mixed" : topBucket;

  const sortedDays = [...uniqueDays].sort();
  let longestStreakDays = 1;
  let currentStreak = 1;
  for (let i = 1; i < sortedDays.length; i += 1) {
    const gap = diffDays(sortedDays[i - 1], sortedDays[i]);
    if (gap === 1) {
      currentStreak += 1;
      if (currentStreak > longestStreakDays) {
        longestStreakDays = currentStreak;
      }
    } else {
      currentStreak = 1;
    }
  }

  const weekRecords: { weekStartDate: string; activityCount: number }[] = [];
  for (const [weekStartDate, activityCount] of weekCounts) {
    weekRecords.push({ weekStartDate, activityCount });
  }
  const mostActiveWeek = maxBy(
    weekRecords,
    (candidate, current) =>
      candidate.activityCount > current.activityCount ||
      (candidate.activityCount === current.activityCount &&
        candidate.weekStartDate < current.weekStartDate),
  );

  const seasonalDistribution: SeasonCount[] = [
    { season: "winter", activityCount: seasonCounts.winter },
    { season: "spring", activityCount: seasonCounts.spring },
    { season: "summer", activityCount: seasonCounts.summer },
    { season: "fall", activityCount: seasonCounts.fall },
  ];

  const favoriteSeason = maxBy(
    seasonalDistribution,
    (candidate, current) => candidate.activityCount > current.activityCount,
  );

  return {
    mostActiveMonth,
    monthlyDistribution,
    favoriteWeekday,
    weekdayDistribution,
    favoriteHour,
    hourDistribution,
    timeOfDayProfile,
    longestStreakDays,
    mostActiveWeek,
    seasonalDistribution,
    favoriteSeason,
  };
}
