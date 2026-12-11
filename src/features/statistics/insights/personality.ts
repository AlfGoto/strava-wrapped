import type {
  AllTimeTotals,
  AthleteInsight,
  CalendarRhythm,
  ElevationComparisons,
} from "@/lib/types/wrapped";
import type { TimedActivity } from "../local-time";
import { effectiveAverageSpeedMps } from "../records/personal";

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
  const urban = urbanInsight(context);
  if (urban) matched.push(urban);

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
  const denseCalendar = spanDays >= 14 && density >= 0.4;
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
  if (
    (total === undefined || total < 10_000) &&
    (average === undefined || average < 250)
  ) {
    return undefined;
  }
  const evidence: AthleteInsight["evidence"] = [];
  if (total !== undefined) {
    evidence.push({
      label: "Total elevation gain",
      value: `${Math.round(total)} m`,
    });
  }
  if (average !== undefined) {
    evidence.push({
      label: "Average elevation gain",
      value: `${Math.round(average)} m`,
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
  for (const item of context.timed) {
    if (item.activity.movingTimeSeconds !== undefined) {
      movingSamples += 1;
    }
  }
  const averageMoving =
    context.totals.movingTimeSeconds !== undefined && movingSamples > 0
      ? context.totals.movingTimeSeconds / movingSamples
      : undefined;
  const longAverage = averageMoving !== undefined && averageMoving >= 3600;
  const longDistance =
    context.totals.distanceMeters !== undefined &&
    context.totals.distanceMeters >= 500_000;
  if (!longAverage && !longDistance) {
    return undefined;
  }
  const evidence: AthleteInsight["evidence"] = [];
  if (context.totals.movingTimeSeconds !== undefined) {
    evidence.push({
      label: "Time moving",
      value: `${Math.round(context.totals.movingTimeSeconds / 3600)} h`,
    });
  }
  if (averageMoving !== undefined) {
    evidence.push({
      label: "Average moving time",
      value: `${Math.round(averageMoving / 60)} min`,
    });
  }
  if (context.totals.distanceMeters !== undefined) {
    evidence.push({
      label: "Distance",
      value: `${Math.round(context.totals.distanceMeters / 1000)} km`,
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

function speedInsight(context: InsightContext): AthleteInsight | undefined {
  let fastRuns = 0;
  let fastRides = 0;
  let topSpeed: { sport: string; activityId: string; mps: number } | undefined;
  for (const item of context.timed) {
    const speed = effectiveAverageSpeedMps(
      item.activity.distanceMeters,
      item.activity.movingTimeSeconds,
      item.activity.averageSpeedMps,
    );
    if (speed === undefined) {
      continue;
    }
    if (
      (item.activity.sportType === "running" ||
        item.activity.sportType === "walking" ||
        item.activity.sportType === "hiking") &&
      speed >= 3.33
    ) {
      fastRuns += 1;
    }
    if (item.activity.sportType === "cycling" && speed >= 8.33) {
      fastRides += 1;
    }
    if (
      topSpeed === undefined ||
      speed > topSpeed.mps ||
      (speed === topSpeed.mps && item.activity.id < topSpeed.activityId)
    ) {
      topSpeed = {
        sport: item.activity.sportType,
        activityId: item.activity.id,
        mps: speed,
      };
    }
  }
  if (fastRuns === 0 && fastRides === 0) {
    return undefined;
  }
  const evidence: AthleteInsight["evidence"] = [];
  if (fastRuns > 0) {
    evidence.push({
      label: "Fast run / walk / hike efforts",
      value: String(fastRuns),
    });
  }
  if (fastRides > 0) {
    evidence.push({
      label: "Fast rides",
      value: String(fastRides),
    });
  }
  if (topSpeed) {
    evidence.push({
      label: "Top average speed",
      value: `${(topSpeed.mps * 3.6).toFixed(1)} km/h (${topSpeed.sport})`,
    });
  }
  return {
    id: "speed-addict",
    title: "The Speed Addict",
    description: "The clock is the opponent.",
    evidence,
  };
}

function urbanInsight(context: InsightContext): AthleteInsight | undefined {
  if (context.totals.distinctSports < 3) {
    return undefined;
  }
  return {
    id: "urban-explorer",
    title: "The Urban Explorer",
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
  const startParts = start.split("-");
  const endParts = end.split("-");
  const startUtc = Date.UTC(
    Number(startParts[0]),
    Number(startParts[1]) - 1,
    Number(startParts[2]),
  );
  const endUtc = Date.UTC(
    Number(endParts[0]),
    Number(endParts[1]) - 1,
    Number(endParts[2]),
  );
  return Math.round((endUtc - startUtc) / 86_400_000) + 1;
}
