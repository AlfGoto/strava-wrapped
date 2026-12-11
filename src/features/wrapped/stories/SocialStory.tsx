"use client";

import { formatCount, formatDistanceKm } from "@/features/wrapped/format";
import type { CrewMate, WrappedSummary } from "@/lib/types/wrapped";

function mateLine(mate: CrewMate): string {
  const together = `${formatCount(mate.activityCount)} together`;
  if (mate.distanceMeters === undefined) {
    return together;
  }
  return `${together} · ${formatDistanceKm(mate.distanceMeters)}`;
}

export function SocialStory({ summary }: { summary: WrappedSummary }) {
  const social = summary.social;
  if (social === undefined) {
    return null;
  }
  const lead = social.crew[0];
  const left = social.crew[1];
  const right = social.crew[2];
  const extra = social.crew.slice(3);
  const showSupport =
    social.kudosGiven > 0 || social.likesGiven > 0 || social.commentsWritten > 0;

  return (
    <article
      data-story="social"
      className="flex h-full min-h-0 flex-col overflow-hidden px-5 pb-4 pt-2"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.28em] text-magenta">
        Your crew & community
      </p>
      {lead === undefined ? (
        <h2 className="mt-2 text-[1.7rem] font-extrabold leading-none tracking-tight">
          Supporter stats
        </h2>
      ) : (
        <div className="mt-2 min-h-0">
          <h2 className="line-clamp-1 text-[1.7rem] font-extrabold leading-none tracking-tight">
            {lead.name}
          </h2>
          <p className="mt-1 text-xs text-muted">{mateLine(lead)}</p>
          {left !== undefined || right !== undefined ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {left !== undefined ? (
                <div className="min-w-0 rounded-2xl border border-line bg-surface/80 px-2.5 py-2">
                  <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-cyan">
                    2
                  </p>
                  <p className="mt-1 truncate text-sm font-extrabold">{left.name}</p>
                  <p className="truncate text-[0.65rem] text-muted">{mateLine(left)}</p>
                </div>
              ) : null}
              {right !== undefined ? (
                <div className="min-w-0 rounded-2xl border border-line bg-surface/80 px-2.5 py-2">
                  <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-coral">
                    3
                  </p>
                  <p className="mt-1 truncate text-sm font-extrabold">{right.name}</p>
                  <p className="truncate text-[0.65rem] text-muted">{mateLine(right)}</p>
                </div>
              ) : null}
            </div>
          ) : null}
          {extra.length > 0 ? (
            <ol className="mt-2 flex flex-col gap-1">
              {extra.map((mate, index) => (
                <li
                  key={mate.athleteId}
                  className="flex min-w-0 items-baseline justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate font-bold">
                    <span className="mr-1.5 text-muted">{index + 4}</span>
                    {mate.name}
                  </span>
                  <span className="shrink-0 text-muted">{mateLine(mate)}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      )}
      {showSupport ? (
        <div className="mt-3 rounded-[1.25rem] border border-magenta/40 bg-magenta/10 px-3 py-2">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-magenta">
            Supporter stats
          </p>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            <div className="min-w-0">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">Kudos</dt>
              <dd className="text-lg font-extrabold leading-tight">
                {formatCount(social.kudosGiven)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">Likes</dt>
              <dd className="text-lg font-extrabold leading-tight">
                {formatCount(social.likesGiven)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[0.6rem] uppercase tracking-[0.12em] text-muted">Comments</dt>
              <dd className="text-lg font-extrabold leading-tight">
                {formatCount(social.commentsWritten)}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </article>
  );
}
