import { computeGeographySummary } from "@/features/geography";
import {
  normalizedActivitySchema,
  type NormalizedActivity,
} from "@/lib/schemas/activity";
import type { WrappedSummary } from "@/lib/types/wrapped";
import { computeTotals } from "./calculations/totals";
import { computeCalendar } from "./calendar/rhythm";
import { computeYearlyEvolution } from "./calendar/yearly";
import { computeElevationComparisons } from "./comparisons/elevation";
import { computeInsights } from "./insights/personality";
import {
  getLocalDateTime,
  parseInstantMs,
  type TimedActivity,
} from "./local-time";
import { computeRecords } from "./records/personal";
import { computeSportBreakdown } from "./sports/breakdown";

function definedFieldCount(activity: NormalizedActivity): number {
  let count = 0;
  for (const value of Object.values(activity)) {
    if (value !== undefined) {
      count += 1;
    }
  }
  return count;
}

function preferredDuplicate(
  a: NormalizedActivity,
  b: NormalizedActivity,
): NormalizedActivity {
  const countA = definedFieldCount(a);
  const countB = definedFieldCount(b);
  if (countA !== countB) {
    return countA > countB ? a : b;
  }
  if (a.startDate !== b.startDate) {
    return a.startDate < b.startDate ? a : b;
  }
  const keyA = JSON.stringify(Object.entries(a).sort());
  const keyB = JSON.stringify(Object.entries(b).sort());
  return keyA <= keyB ? a : b;
}

export function generateWrapped(input: {
  activities: NormalizedActivity[];
}): WrappedSummary {
  const parsed: NormalizedActivity[] = [];
  for (const activity of input.activities) {
    parsed.push(normalizedActivitySchema.parse(activity));
  }

  const byId = new Map<string, NormalizedActivity>();
  for (const activity of parsed) {
    const existing = byId.get(activity.id);
    if (existing === undefined) {
      byId.set(activity.id, activity);
    } else {
      byId.set(activity.id, preferredDuplicate(existing, activity));
    }
  }

  const unique = [...byId.values()];
  unique.sort((a, b) => {
    const sortA = parseInstantMs(a.startDate);
    const sortB = parseInstantMs(b.startDate);
    if (sortA !== sortB) {
      return sortA - sortB;
    }
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
  });

  const timed: TimedActivity[] = unique.map((activity) => ({
    activity,
    local: getLocalDateTime(activity),
  }));

  const totals = computeTotals(timed);
  const sports = computeSportBreakdown(timed);
  const calendar = computeCalendar(timed);
  const yearly = computeYearlyEvolution(timed);
  const records = computeRecords(timed);
  const comparisons = computeElevationComparisons(timed);
  const insights = computeInsights({
    timed,
    totals,
    calendar,
    comparisons,
  });

  const geography = computeGeographySummary(unique);
  if (geography === undefined) {
    return { totals, sports, calendar, yearly, records, comparisons, insights };
  }
  return {
    totals,
    sports,
    calendar,
    yearly,
    records,
    comparisons,
    insights,
    geography,
  };
}
