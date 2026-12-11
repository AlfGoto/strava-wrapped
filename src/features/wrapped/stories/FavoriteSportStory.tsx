import {
  formatCount,
  formatDistanceKm,
  formatMovingTime,
  formatSportLabel,
  pluralize,
} from "@/features/wrapped/format";
import type { SportBreakdown, WrappedSummary } from "@/lib/types/wrapped";

const RANK_COLORS = ["#fc4c02", "#ff2d6a", "#c8f542", "#3ee8ff", "#ff6b4a", "#a39b92"];

export function FavoriteSportStory({ summary }: { summary: WrappedSummary }) {
  const favorite = summary.sports[0];

  return (
    <article className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-5 pb-5 pt-3 sm:gap-5 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-strava">
        Favorite sport
      </p>
      {favorite ? (
        <FavoriteHero sport={favorite} />
      ) : (
        <h2 className="text-4xl font-extrabold leading-none">No sports yet.</h2>
      )}
      <div className="min-h-0 flex-1 overflow-hidden rounded-[1.75rem] border border-line bg-surface/70 p-3 sm:p-5">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
          Every sport, by activities
        </p>
        {summary.sports.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing ranked in this history.</p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2.5">
            {summary.sports.map((sport, index) => (
              <li key={sport.sportType} className="min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 text-sm font-bold text-foreground">
                    <span className="mr-2 text-xs text-muted">{index + 1}</span>
                    {formatSportLabel(sport.sportType)}
                  </p>
                  <p className="shrink-0 text-xs text-muted">
                    {pluralize(sport.activityCount, "activity", "activities")}
                  </p>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(sport.sharePercent, 100)}%`,
                      backgroundColor: RANK_COLORS[index] ?? "#a39b92",
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  );
}

function FavoriteHero({ sport }: { sport: SportBreakdown }) {
  return (
    <div>
      <h2 className="text-[2.6rem] font-extrabold leading-[0.85] tracking-tight text-foreground sm:text-7xl">
        {formatSportLabel(sport.sportType)}
      </h2>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        <HeroStat
          label="Distance"
          value={
            sport.distanceMeters === undefined
              ? "—"
              : formatDistanceKm(sport.distanceMeters)
          }
        />
        <HeroStat
          label="Moving"
          value={
            sport.movingTimeSeconds === undefined
              ? "—"
              : formatMovingTime(sport.movingTimeSeconds)
          }
        />
        <HeroStat label="Activities" value={formatCount(sport.activityCount)} />
      </dl>
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-background/50 px-2 py-2">
      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-xs font-extrabold leading-snug text-foreground">{value}</dd>
    </div>
  );
}
