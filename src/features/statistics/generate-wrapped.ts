import { normalizedActivitySchema } from "@/lib/schemas/activity";
import type { NormalizedActivity } from "@/lib/types/activity";
import type { WrappedSummary } from "@/lib/types/wrapped";
import { computeTotals } from "./calculations/totals";
import { computeCalendar } from "./calendar/rhythm";
import { computeElevationComparisons } from "./comparisons/elevation";
import { computeInsights } from "./insights/personality";
import {
  getLocalDateTime,
  parseInstantMs,
  type TimedActivity,
} from "./local-time";
import { computeRecords } from "./records/personal";
import { computeSportBreakdown } from "./sports/breakdown";

export function generateWrapped(input: {
  activities: NormalizedActivity[];
}): WrappedSummary {
  const parsed: NormalizedActivity[] = [];
  for (const activity of input.activities) {
    parsed.push(normalizedActivitySchema.parse(activity));
  }

  const byId = new Map<string, NormalizedActivity>();
  for (const activity of parsed) {
    if (!byId.has(activity.id)) {
      byId.set(activity.id, activity);
    }
  }

  const unique = [...byId.values()];
  unique.sort((a, b) => {
    const timeA = parseInstantMs(a.startDate);
    const timeB = parseInstantMs(b.startDate);
    const sortA = Number.isNaN(timeA) ? 0 : timeA;
    const sortB = Number.isNaN(timeB) ? 0 : timeB;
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
  const records = computeRecords(timed);
  const comparisons = computeElevationComparisons(timed);
  const insights = computeInsights({
    timed,
    totals,
    calendar,
    comparisons,
  });

  return { totals, sports, calendar, records, comparisons, insights };
}
