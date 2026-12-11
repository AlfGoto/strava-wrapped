"use client";

import {
  formatCount,
  formatDistanceKm,
  formatMovingTime,
  pluralize,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function GearStory({ summary }: { summary: WrappedSummary }) {
  const gear = summary.gear;
  const lead = gear?.ranking[0];
  if (gear === undefined || lead === undefined) {
    return null;
  }
  const others = gear.ranking.slice(1, 4);
  const hidden = gear.ranking.length - 1 - others.length;
  const leadDistance = lead.distanceMeters ?? 0;

  return (
    <article
      data-story="gear"
      className="flex h-full min-h-0 flex-col overflow-hidden px-5 pb-4 pt-2"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-lime">
        Gear hall of fame
      </p>
      <h2 className="mt-2 line-clamp-2 text-[1.7rem] font-extrabold leading-[0.92] tracking-tight text-foreground">
        {lead.name}
      </h2>
      <p className="mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
        {lead.kind === "shoe" ? "Shoe" : lead.kind === "bike" ? "Bike" : "Gear"} · all-time
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        <div className="min-w-0 rounded-2xl border border-line bg-surface/80 px-2 py-2">
          <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Distance
          </dt>
          <dd className="mt-1 truncate text-sm font-extrabold text-foreground">
            {lead.distanceMeters === undefined ? "—" : formatDistanceKm(lead.distanceMeters)}
          </dd>
        </div>
        <div className="min-w-0 rounded-2xl border border-line bg-surface/80 px-2 py-2">
          <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Outings
          </dt>
          <dd className="mt-1 truncate text-sm font-extrabold text-foreground">
            {formatCount(lead.activityCount)}
          </dd>
        </div>
        <div className="min-w-0 rounded-2xl border border-line bg-surface/80 px-2 py-2">
          <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Moving
          </dt>
          <dd className="mt-1 truncate text-sm font-extrabold text-foreground">
            {lead.movingTimeSeconds === undefined
              ? "—"
              : formatMovingTime(lead.movingTimeSeconds)}
          </dd>
        </div>
      </dl>
      {others.length > 0 ? (
        <div className="mt-3 min-h-0 flex-1 overflow-hidden rounded-[1.25rem] border border-line bg-background/40 px-3 py-2">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-muted">
            Also in the shed
          </p>
          <ol className="mt-2 flex flex-col gap-2">
            {others.map((item, index) => {
              const width =
                leadDistance > 0 && item.distanceMeters !== undefined
                  ? Math.min(100, (item.distanceMeters / leadDistance) * 100)
                  : 0;
              return (
                <li key={item.name} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-bold text-foreground">
                      <span className="mr-1.5 text-xs text-muted">{index + 2}</span>
                      {item.name}
                    </p>
                    <p className="shrink-0 text-[0.65rem] text-muted">
                      {item.distanceMeters === undefined
                        ? pluralize(item.activityCount, "outing", "outings")
                        : formatDistanceKm(item.distanceMeters)}
                    </p>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-lime"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          {hidden > 0 ? (
            <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
              +{formatCount(hidden)} more
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
