"use client";

import type { ReactNode } from "react";
import { AnimatedNumber } from "@/features/wrapped/components/AnimatedNumber";
import {
  formatCount,
  formatCoveredPeriod,
  formatDistanceKm,
  formatElevationM,
  formatMovingTime,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function OverviewStory({ summary }: { summary: WrappedSummary }) {
  const totals = summary.totals;

  return (
    <article className="flex h-full flex-col justify-end gap-6 px-5 pb-10 pt-4 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-lime">
        All-time overview
      </p>
      <h2 className="text-[4.25rem] font-extrabold leading-[0.8] tracking-tight text-foreground sm:text-[6.5rem]">
        <AnimatedNumber value={totals.activityCount} format={formatCount} />
      </h2>
      <p className="text-lg font-semibold text-muted sm:text-2xl">
        activities across your whole history
      </p>
      <p className="text-sm text-muted">
        {formatCoveredPeriod(
          totals.firstLocalDateKey,
          totals.lastLocalDateKey,
        )}
      </p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Metric
          label="Distance"
          value={
            totals.distanceMeters === undefined ? (
              "—"
            ) : (
              <AnimatedNumber
                value={totals.distanceMeters}
                format={formatDistanceKm}
              />
            )
          }
        />
        <Metric
          label="Moving time"
          value={
            totals.movingTimeSeconds === undefined ? (
              "—"
            ) : (
              <AnimatedNumber
                value={totals.movingTimeSeconds}
                format={formatMovingTime}
              />
            )
          }
        />
        <Metric
          label="Elevation"
          value={
            totals.elevationGainMeters === undefined ? (
              "—"
            ) : (
              <AnimatedNumber
                value={totals.elevationGainMeters}
                format={formatElevationM}
              />
            )
          }
        />
        <Metric
          label="Active days"
          value={
            <AnimatedNumber
              value={totals.distinctActiveDays}
              format={formatCount}
            />
          }
        />
        <Metric
          label="Sports"
          value={
            <AnimatedNumber
              value={totals.distinctSports}
              format={formatCount}
            />
          }
        />
        <Metric
          label="Covered period"
          value={formatCoveredPeriod(
            totals.firstLocalDateKey,
            totals.lastLocalDateKey,
          )}
        />
      </dl>
    </article>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/70 px-4 py-3">
      <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-lg font-extrabold leading-tight text-foreground">
        {value}
      </dd>
    </div>
  );
}
