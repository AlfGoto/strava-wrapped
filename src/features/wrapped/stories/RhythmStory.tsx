"use client";

import { useReducedMotion } from "framer-motion";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  formatClockHour,
  formatOptionalCount,
  pluralize,
} from "@/features/wrapped/format";
import type {
  SeasonName,
  TimeOfDayProfile,
  WrappedSummary,
  YearlyEvolution,
} from "@/lib/types/wrapped";

const TIME_OF_DAY_LABEL: Record<TimeOfDayProfile, string> = {
  "early-bird": "Early bird",
  midday: "Midday",
  evening: "Evening",
  "night-owl": "Night owl",
  mixed: "All hours",
};

const SEASON_LABEL: Record<SeasonName, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
};

export function RhythmStory({ summary }: { summary: WrappedSummary }) {
  const reduceMotion = useReducedMotion();
  const calendar = summary.calendar;
  const favoriteSeason = calendar.favoriteSeason;
  const seasonPeak = Math.max(
    0,
    ...calendar.seasonalDistribution.map((season) => season.activityCount),
  );
  const yearChart = summary.yearly.years.map((row) => ({
    year: String(row.year),
    activities: row.activityCount,
  }));

  return (
    <article className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-5 pb-5 pt-3 sm:gap-4 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-cyan">
        Sporting rhythm
      </p>
      <h2 className="text-[1.7rem] font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
        When you move,
        <br />
        and the year that led.
      </h2>
      <div className="grid grid-cols-3 gap-2">
        <Fact
          label="Peak hour"
          value={
            calendar.favoriteHour
              ? formatClockHour(calendar.favoriteHour.hour)
              : "—"
          }
        />
        <Fact
          label="Profile"
          value={
            calendar.timeOfDayProfile
              ? TIME_OF_DAY_LABEL[calendar.timeOfDayProfile]
              : "—"
          }
        />
        <Fact
          label="Season"
          value={favoriteSeason ? SEASON_LABEL[favoriteSeason.season] : "—"}
        />
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {calendar.seasonalDistribution.map((season) => (
          <div key={season.season} className="min-w-0">
            <div className="flex h-10 items-end rounded-lg bg-line/50">
              <div
                className={`w-full rounded-lg ${
                  favoriteSeason?.season === season.season ? "bg-cyan" : "bg-cyan/35"
                }`}
                style={{
                  height:
                    seasonPeak === 0
                      ? "0%"
                      : `${(season.activityCount / seasonPeak) * 100}%`,
                }}
              />
            </div>
            <p className="mt-1 truncate text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-muted">
              {SEASON_LABEL[season.season]}
            </p>
          </div>
        ))}
      </div>
      <div className="min-h-0 flex-1 rounded-3xl border border-line bg-surface/80 p-3">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-lime">
          Biggest year
        </p>
        <p className="mt-1 text-sm font-bold leading-snug text-foreground">
          {biggestYearLine(summary.yearly)}
        </p>
        <div
          className="mt-2 h-24 w-full touch-auto sm:h-32"
          data-story-interactive
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={yearChart} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <XAxis
                dataKey="year"
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                tick={{ fill: "#a39b92", fontSize: 10 }}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "rgba(62, 232, 255, 0.08)" }}
                contentStyle={{
                  background: "#221d2e",
                  border: "1px solid #3a3348",
                  borderRadius: 12,
                  color: "#f6f0e8",
                }}
                formatter={(value) => [
                  formatOptionalCount(typeof value === "number" ? value : undefined),
                  "Activities",
                ]}
              />
              <Bar
                dataKey="activities"
                fill="#3ee8ff"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                isAnimationActive={reduceMotion !== true}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </article>
  );
}

function biggestYearLine(yearly: YearlyEvolution): string {
  const biggest = yearly.biggestYear;
  const first = yearly.years[0];
  if (biggest === undefined || first === undefined) {
    return "No yearly volume yet.";
  }
  if (biggest.year === first.year) {
    return `${biggest.year} leads — ${pluralize(biggest.activityCount, "activity", "activities")}, from the start.`;
  }
  if (biggest.activityCount === first.activityCount) {
    return `${biggest.year} ties ${first.year} on activities, with more distance.`;
  }
  return `${biggest.year} leads with ${pluralize(biggest.activityCount, "activity", "activities")}, from ${pluralize(first.activityCount, "activity", "activities")} in ${first.year}.`;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line/80 bg-background/40 px-2 py-2">
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-extrabold text-foreground">{value}</p>
    </div>
  );
}
