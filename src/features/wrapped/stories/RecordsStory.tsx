import {
  formatCount,
  formatDateKey,
  formatDistanceKm,
  formatElevationM,
  formatMonthYear,
  formatMovingTime,
  formatSpeedKmh,
  formatSportLabel,
  pluralize,
} from "@/features/wrapped/format";
import type { SportRecords, WrappedSummary } from "@/lib/types/wrapped";

const MAX_VISIBLE_SPORT_RECORDS = 4;

function sportRecordWindow<T>(sports: readonly T[]): {
  shown: readonly T[];
  hiddenCount: number;
} {
  if (sports.length <= MAX_VISIBLE_SPORT_RECORDS) {
    return { shown: sports, hiddenCount: 0 };
  }
  return {
    shown: sports.slice(0, MAX_VISIBLE_SPORT_RECORDS),
    hiddenCount: sports.length - MAX_VISIBLE_SPORT_RECORDS,
  };
}

export function RecordsStory({ summary }: { summary: WrappedSummary }) {
  const records = summary.records;
  const busiestDay = records.mostActiveDay;
  const biggestMonth = records.biggestMonth;
  const sports = sportRecordWindow(records.bySport);

  return (
    <article className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-5 pb-5 pt-3 sm:gap-4 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-coral">
        Personal records
      </p>
      <h2 className="text-[1.85rem] font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
        Kept inside
        <br />
        each sport.
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <Milestone
          label="Busiest day"
          value={busiestDay ? formatDateKey(busiestDay.dateKey) : "—"}
          detail={
            busiestDay
              ? pluralize(busiestDay.activityCount, "activity", "activities")
              : undefined
          }
        />
        <Milestone
          label="Biggest month"
          value={
            biggestMonth
              ? formatMonthYear(biggestMonth.year, biggestMonth.month)
              : "—"
          }
          detail={
            biggestMonth
              ? pluralize(biggestMonth.activityCount, "activity", "activities")
              : undefined
          }
        />
        <Milestone
          label="Longest session"
          value={
            records.longestDuration
              ? formatMovingTime(records.longestDuration.value)
              : "—"
          }
        />
        <Milestone
          label="Biggest climb"
          value={
            records.biggestElevationGain
              ? formatElevationM(records.biggestElevationGain.value)
              : "—"
          }
        />
      </div>
      <ul className="rounded-[1.75rem] border border-line bg-surface/75">
        {sports.shown.length === 0 ? (
          <li className="px-4 py-3 text-sm text-muted">No sport records yet.</li>
        ) : (
          sports.shown.map((sport) => (
            <li
              key={sport.sportType}
              className="border-b border-line/80 px-4 py-2 last:border-b-0"
            >
              <p className="text-sm font-bold text-foreground">
                {formatSportLabel(sport.sportType)}
              </p>
              <p className="text-xs leading-snug text-muted">{sportRecordLine(sport)}</p>
            </li>
          ))
        )}
        {sports.hiddenCount > 0 ? (
          <li className="px-4 py-2 text-xs font-semibold text-muted">
            +{formatCount(sports.hiddenCount)} more
          </li>
        ) : null}
      </ul>
    </article>
  );
}

function sportRecordLine(sport: SportRecords): string {
  const chips: string[] = [];
  if (sport.longestDistance) {
    chips.push(formatDistanceKm(sport.longestDistance.value));
  }
  if (sport.fastestAverageSpeed) {
    chips.push(formatSpeedKmh(sport.fastestAverageSpeed.value));
  }
  if (sport.longestMovingTime) {
    chips.push(formatMovingTime(sport.longestMovingTime.value));
  }
  if (sport.biggestElevationGain) {
    chips.push(formatElevationM(sport.biggestElevationGain.value));
  }
  if (sport.highestAveragePower) {
    chips.push(`${formatCount(sport.highestAveragePower.value)} W`);
  }
  if (sport.highestAverageHeartRate) {
    chips.push(`${formatCount(sport.highestAverageHeartRate.value)} bpm`);
  }
  return chips.length === 0 ? "No measurable record" : chips.join(" · ");
}

function Milestone({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-line/80 bg-background/40 px-3 py-2">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-extrabold text-foreground">{value}</p>
      {detail ? <p className="truncate text-xs text-muted">{detail}</p> : null}
    </div>
  );
}
