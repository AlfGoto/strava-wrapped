"use client";

import { formatCount, formatSportLabel } from "@/features/wrapped/format";
import type { AthleteInsight, WrappedSummary } from "@/lib/types/wrapped";

export function PersonalityStory({ summary }: { summary: WrappedSummary }) {
  const headline = summary.insights[0];
  const supporting = summary.insights.slice(1, 3);
  const topSports = summary.sports.slice(0, 3);

  return (
    <article className="flex h-full min-h-0 flex-col justify-center gap-3 overflow-hidden px-5 pb-6 pt-3 sm:gap-5 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-cyan">
        Your sporting personality
      </p>
      <div className="relative min-h-0 overflow-hidden rounded-[1.75rem] border border-line bg-linear-to-br from-surface via-background to-[#2a1230] p-4 shadow-[0_0_80px_color-mix(in_srgb,var(--color-magenta)_18%,transparent)] sm:p-7">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-lime">
          Athlete ID
        </p>
        {headline ? (
          <Identity headline={headline} />
        ) : (
          <p className="mt-4 text-2xl font-extrabold">
            Not enough history for a profile yet.
          </p>
        )}
        <ul className="mt-4 flex flex-wrap gap-2 sm:mt-6">
          {topSports.map((sport) => (
            <li
              key={sport.sportType}
              className="rounded-full border border-strava/50 bg-strava/15 px-3 py-1 text-xs font-semibold text-foreground"
            >
              {formatSportLabel(sport.sportType)} · {formatCount(sport.sharePercent)}%
            </li>
          ))}
        </ul>
      </div>
      {supporting.length > 0 ? (
        <ul className="flex min-h-0 flex-col gap-2">
          {supporting.map((insight) => (
            <li
              key={insight.id}
              className="rounded-2xl border border-line bg-surface/60 px-4 py-2.5 sm:py-3"
            >
              <p className="text-sm font-bold text-foreground">{insight.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {insight.description}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function Identity({ headline }: { headline: AthleteInsight }) {
  return (
    <>
      <h2 className="mt-2 text-[1.85rem] font-extrabold leading-[0.95] tracking-tight sm:mt-3 sm:text-5xl">
        {headline.title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">
        {headline.description}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-3">
        {headline.evidence.map((item) => (
          <div key={item.label} className="rounded-xl bg-background/70 px-3 py-2">
            <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-magenta">
              {item.label}
            </dt>
            <dd className="mt-1 text-sm font-bold text-foreground">{item.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
