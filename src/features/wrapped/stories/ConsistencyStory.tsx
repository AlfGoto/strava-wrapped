"use client";

import { useReducedMotion } from "framer-motion";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatMonthYear,
  formatOptionalCount,
  formatWeekOf,
  pluralize,
  weekdayShort,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function ConsistencyStory({ summary }: { summary: WrappedSummary }) {
  const reduceMotion = useReducedMotion();
  const calendar = summary.calendar;
  const mostActiveMonth = calendar.mostActiveMonth;
  const favoriteWeekday = calendar.favoriteWeekday;
  const mostActiveWeek = calendar.mostActiveWeek;

  return (
    <article className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-5 pb-6 pt-3 sm:gap-5 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-magenta">
        Your consistency
      </p>
      <h2 className="text-[1.85rem] font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
        The calendar
        <br />
        <span className="bg-linear-to-r from-magenta to-lime bg-clip-text text-transparent">
          never lies.
        </span>
      </h2>

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <Fact
          label="Most active month"
          value={
            mostActiveMonth
              ? formatMonthYear(mostActiveMonth.year, mostActiveMonth.month)
              : "—"
          }
          detail={
            mostActiveMonth
              ? pluralize(mostActiveMonth.activityCount, "activity", "activities")
              : undefined
          }
        />
        <Fact
          label="Favorite day"
          value={favoriteWeekday ? favoriteWeekday.label : "—"}
          detail={
            favoriteWeekday
              ? pluralize(favoriteWeekday.activityCount, "activity", "activities")
              : undefined
          }
        />
        <Fact
          label="Longest streak"
          value={pluralize(calendar.longestStreakDays, "day")}
        />
        <Fact
          label="Busiest week"
          value={
            mostActiveWeek
              ? formatWeekOf(mostActiveWeek.weekStartDate)
              : "—"
          }
          detail={
            mostActiveWeek
              ? pluralize(mostActiveWeek.activityCount, "activity", "activities")
              : undefined
          }
        />
      </div>

      <div className="min-h-0 flex-1 rounded-3xl border border-line bg-surface/80 p-3 sm:p-4">
        <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted sm:mb-3">
          Activities by weekday
        </p>
        <div
          className="h-[min(22vh,180px)] w-full touch-auto sm:h-[min(28vh,220px)]"
          data-story-interactive
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={calendar.weekdayDistribution}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
            >
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#a39b92", fontSize: 11 }}
                tickFormatter={weekdayShort}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: "rgba(200, 245, 66, 0.08)" }}
                contentStyle={{
                  background: "#221d2e",
                  border: "1px solid #3a3348",
                  borderRadius: 12,
                  color: "#f6f0e8",
                }}
                formatter={(value) => [
                  formatOptionalCount(
                    typeof value === "number" ? value : undefined,
                  ),
                  "Activities",
                ]}
              />
              <Bar
                dataKey="activityCount"
                fill="#c8f542"
                radius={[8, 8, 0, 0]}
                maxBarSize={36}
                isAnimationActive={!reduceMotion}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </article>
  );
}

function Fact({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-2xl border border-line/80 bg-background/40 px-3 py-2 sm:px-4 sm:py-3">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold leading-tight text-foreground sm:text-base">
        {value}
      </p>
      {detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}
    </div>
  );
}
