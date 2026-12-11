import {
  formatCoveredPeriod,
  formatDistanceKm,
  formatElevationM,
  formatMovingTime,
  formatSportLabel,
  pluralize,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function RecapStory({ summary }: { summary: WrappedSummary }) {
  const totals = summary.totals;
  const favorite = summary.sports[0];
  const personality = summary.insights[0];

  return (
    <article className="flex h-full min-h-0 flex-col justify-center overflow-hidden px-4 pb-5 pt-3 sm:px-8 sm:pb-10 sm:pt-4">
      <div
        data-recap-card
        className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-[1.75rem] border border-line bg-linear-to-br from-surface via-background to-[#2a1230] p-5 shadow-[0_0_80px_color-mix(in_srgb,var(--color-strava)_16%,transparent)]"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-strava">
            Final recap
          </p>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-lime">
            All-time
          </p>
        </div>
        <p className="text-xs text-muted">
          {formatCoveredPeriod(totals.firstLocalDateKey, totals.lastLocalDateKey)}
        </p>
        <div>
          <p className="text-4xl font-extrabold leading-none tracking-tight text-foreground">
            {pluralize(totals.activityCount, "activity", "activities")}
          </p>
          <p className="mt-2 text-sm font-semibold text-muted">on the record</p>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          <RecapStat
            label="Distance"
            value={
              totals.distanceMeters === undefined
                ? "—"
                : formatDistanceKm(totals.distanceMeters)
            }
          />
          <RecapStat
            label="Time"
            value={
              totals.movingTimeSeconds === undefined
                ? "—"
                : formatMovingTime(totals.movingTimeSeconds)
            }
          />
          <RecapStat
            label="Climb"
            value={
              totals.elevationGainMeters === undefined
                ? "—"
                : formatElevationM(totals.elevationGainMeters)
            }
          />
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rounded-full bg-strava px-3 py-1 text-xs font-bold text-background">
            {favorite
              ? `No. 1 · ${formatSportLabel(favorite.sportType)}`
              : "No favorite sport"}
          </p>
          <p className="rounded-full border border-lime/50 px-3 py-1 text-xs font-bold text-lime">
            {personality ? personality.title : "No personality badge"}
          </p>
        </div>
      </div>
    </article>
  );
}

function RecapStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-extrabold text-foreground">{value}</dd>
    </div>
  );
}
