import type { SportType } from "@/lib/schemas/activity";
import type {
  AllTimeTotals,
  AthleteInsight,
  CalendarRhythm,
  ElevationComparisons,
} from "@/lib/types/wrapped";
import { diffDays, type TimedActivity } from "../local-time";
import {
  effectiveAverageSpeedMps,
  qualifiesForSpeedSample,
} from "../records/personal";

type InsightContext = {
  timed: TimedActivity[];
  totals: AllTimeTotals;
  calendar: CalendarRhythm;
  comparisons: ElevationComparisons;
};

export function computeInsights(context: InsightContext): AthleteInsight[] {
  if (context.timed.length === 0) {
    return [];
  }

  if (context.timed.length < 10) {
    return [
      {
        id: "getting-started",
        title: "Just Getting Started",
        description:
          "Fewer than 10 activities in this archive. Personality profiles need more volume to stay honest.",
        evidence: [
          {
            label: "Activities",
            value: String(context.totals.activityCount),
          },
          {
            label: "Active days",
            value: String(context.totals.distinctActiveDays),
          },
        ],
      },
    ];
  }

  const matched: AthleteInsight[] = [];
  const consistency = consistencyInsight(context);
  if (consistency) matched.push(consistency);
  const mountain = mountainInsight(context);
  if (mountain) matched.push(mountain);
  const endurance = enduranceInsight(context);
  if (endurance) matched.push(endurance);
  const weekend = weekendInsight(context);
  if (weekend) matched.push(weekend);
  const speed = speedInsight(context);
  if (speed) matched.push(speed);
  const multiSport = multiSportInsight(context);
  if (multiSport) matched.push(multiSport);

  if (matched.length === 0) {
    matched.push({
      id: "dedicated-athlete",
      title: "The Dedicated Athlete",
      description: "You showed up, logged the work, and built a history worth wrapping.",
      evidence: [
        {
          label: "Activities",
          value: String(context.totals.activityCount),
        },
        {
          label: "Active days",
          value: String(context.totals.distinctActiveDays),
        },
      ],
    });
  }

  return matched;
}

function consistencyInsight(context: InsightContext): AthleteInsight | undefined {
  const streak = context.calendar.longestStreakDays;
  const spanDays = calendarSpanDays(context);
  const density =
    spanDays > 0 ? context.totals.distinctActiveDays / spanDays : 0;
  const denseCalendar = spanDays >= 28 && density >= 0.25;
  if (streak < 7 && !denseCalendar) {
    return undefined;
  }
  return {
    id: "consistency-monster",
    title: "The Consistency Monster",
    description: "Showing up is the sport. Your calendar is the proof.",
    evidence: [
      { label: "Longest streak", value: `${streak} days` },
      {
        label: "Active days",
        value: String(context.totals.distinctActiveDays),
      },
      {
        label: "Days covered",
        value: String(spanDays),
      },
    ],
  };
}

function mountainInsight(context: InsightContext): AthleteInsight | undefined {
  const total = context.comparisons.totalElevationGainMeters;
  const average = context.comparisons.averageElevationGainMeters;
  const distanceKm =
    context.totals.distanceMeters !== undefined && context.totals.distanceMeters > 0
      ? context.totals.distanceMeters / 1000
      : undefined;
  const elevationPerKm =
    total !== undefined && distanceKm !== undefined ? total / distanceKm : undefined;
  const steepAverage = average !== undefined && average >= 250;
  const steepPerKm = elevationPerKm !== undefined && elevationPerKm >= 15;
  if (!steepAverage && !steepPerKm) {
    return undefined;
  }
  const evidence: AthleteInsight["evidence"] = [];
  if (average !== undefined) {
    evidence.push({
      label: "Average elevation gain",
      value: `${Math.round(average)} m / activity`,
    });
  }
  if (elevationPerKm !== undefined) {
    evidence.push({
      label: "Elevation per km",
      value: `${Math.round(elevationPerKm)} m/km`,
    });
  }
  if (context.comparisons.biggestClimb) {
    evidence.push({
      label: "Biggest climb",
      value: `${Math.round(context.comparisons.biggestClimb.value)} m`,
    });
  }
  return {
    id: "mountain-hunter",
    title: "The Mountain Hunter",
    description: "You collect vertical metres like souvenirs.",
    evidence,
  };
}

function enduranceInsight(context: InsightContext): AthleteInsight | undefined {
  let movingSamples = 0;
  let activeMonths = 0;
  for (const item of context.timed) {
    if (item.activity.movingTimeSeconds !== undefined) {
      movingSamples += 1;
    }
  }
  for (const month of context.calendar.monthlyDistribution) {
    if (month.activityCount > 0) {
      activeMonths += 1;
    }
  }
  const averageMoving =
    context.totals.movingTimeSeconds !== undefined && movingSamples > 0
      ? context.totals.movingTimeSeconds / movingSamples
      : undefined;
  const kmPerActiveMonth =
    context.totals.distanceMeters !== undefined && activeMonths > 0
      ? context.totals.distanceMeters / 1000 / activeMonths
      : undefined;
  const longAverage = averageMoving !== undefined && averageMoving >= 3600;
  const highMonthlyVolume =
    kmPerActiveMonth !== undefined && kmPerActiveMonth >= 80;
  if (!longAverage && !highMonthlyVolume) {
    return undefined;
  }
  const evidence: AthleteInsight["evidence"] = [];
  if (averageMoving !== undefined) {
    evidence.push({
      label: "Average moving time",
      value: `${Math.round(averageMoving / 60)} min`,
    });
  }
  if (kmPerActiveMonth !== undefined) {
    evidence.push({
      label: "Km per active month",
      value: `${Math.round(kmPerActiveMonth)} km`,
    });
  }
  return {
    id: "endurance-machine",
    title: "The Endurance Machine",
    description: "Long sessions. Serious time on the move.",
    evidence,
  };
}

function weekendInsight(context: InsightContext): AthleteInsight | undefined {
  let weekendCount = 0;
  for (const item of context.timed) {
    if (item.local.isoWeekday === 6 || item.local.isoWeekday === 7) {
      weekendCount += 1;
    }
  }
  if (weekendCount / context.timed.length < 0.5) {
    return undefined;
  }
  return {
    id: "weekend-explorer",
    title: "The Weekend Explorer",
    description: "Saturday and Sunday own the calendar.",
    evidence: [
      {
        label: "Weekend activities",
        value: `${weekendCount} of ${context.timed.length}`,
      },
      {
        label: "Weekend share",
        value: `${Math.round((weekendCount / context.timed.length) * 100)}%`,
      },
    ],
  };
}

function fastSpeedThreshold(sportType: SportType): number | undefined {
  if (sportType === "cycling") {
    return 8.33;
  }
  if (sportType === "running" || sportType === "walking" || sportType === "hiking") {
    return 3.33;
  }
  return undefined;
}

function speedInsight(context: InsightContext): AthleteInsight | undefined {
  const qualifiedBySport = new Map<SportType, number>();
  const fastBySport = new Map<SportType, number>();
  for (const item of context.timed) {
    if (!qualifiesForSpeedSample(item.activity)) {
      continue;
    }
    const threshold = fastSpeedThreshold(item.activity.sportType);
    if (threshold === undefined) {
      continue;
    }
    const sportType = item.activity.sportType;
    const qualified = qualifiedBySport.get(sportType);
    qualifiedBySport.set(sportType, qualified === undefined ? 1 : qualified + 1);
    const speed = effectiveAverageSpeedMps(
      item.activity.distanceMeters,
      item.activity.movingTimeSeconds,
      item.activity.averageSpeedMps,
    );
    if (speed === undefined || speed < threshold) {
      continue;
    }
    const fast = fastBySport.get(sportType);
    fastBySport.set(sportType, fast === undefined ? 1 : fast + 1);
  }
  const evidence: AthleteInsight["evidence"] = [];
  for (const [sportType, qualified] of qualifiedBySport) {
    const fast = fastBySport.get(sportType);
    if (qualified < 3 || fast === undefined || fast / qualified < 0.3) {
      continue;
    }
    evidence.push({
      label: `Fast ${sportType} efforts`,
      value: String(fast),
    });
  }
  if (evidence.length === 0) {
    return undefined;
  }
  return {
    id: "speed-addict",
    title: "The Speed Addict",
    description: "The clock is the opponent.",
    evidence,
  };
}

function multiSportInsight(context: InsightContext): AthleteInsight | undefined {
  if (context.totals.distinctSports < 3) {
    return undefined;
  }
  return {
    id: "multi-sport-athlete",
    title: "The Multi-Sport Athlete",
    description: "One body, many sports.",
    evidence: [
      {
        label: "Sports",
        value: String(context.totals.distinctSports),
      },
      {
        label: "Activities",
        value: String(context.totals.activityCount),
      },
    ],
  };
}

function calendarSpanDays(context: InsightContext): number {
  const start = context.totals.firstLocalDateKey;
  const end = context.totals.lastLocalDateKey;
  if (!start || !end) {
    return 0;
  }
  return diffDays(start, end) + 1;
}
