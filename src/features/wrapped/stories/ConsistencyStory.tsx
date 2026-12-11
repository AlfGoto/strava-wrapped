"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCount,
  formatMonthYear,
  formatOptionalCount,
  formatWeekOf,
  weekdayShort,
} from "@/features/wrapped/format";
import type { WrappedSummary } from "@/lib/types/wrapped";

export function ConsistencyStory({ summary }: { summary: WrappedSummary }) {
  const calendar = summary.calendar;
  const mostActiveMonth = calendar.mostActiveMonth;
  const favoriteWeekday = calendar.favoriteWeekday;
  const mostActiveWeek = calendar.mostActiveWeek;

  return (
    <article className="flex h-full flex-col gap-5 px-5 pb-10 pt-4 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-magenta">
        Your consistency
      </p>
      <h2 className="text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
        The calendar
        <br />
        <span className="bg-linear-to-r from-magenta to-lime bg-clip-text text-transparent">
          never lies.
        </span>
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <Fact
          label="Most active month"
          value={
            mostActiveMonth
              ? formatMonthYear(mostActiveMonth.year, mostActiveMonth.month)
              : "—"
          }
          detail={
            mostActiveMonth
              ? `${formatCount(mostActiveMonth.activityCount)} activities`
              : undefined
          }
        />
        <Fact
          label="Favorite day"
          value={favoriteWeekday ? favoriteWeekday.label : "—"}
          detail={
            favoriteWeekday
              ? `${formatCount(favoriteWeekday.activityCount)} activities`
              : undefined
          }
        />
        <Fact
          label="Longest streak"
          value={`${formatCount(calendar.longestStreakDays)} days`}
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
              ? `${formatCount(mostActiveWeek.activityCount)} activities`
              : undefined
          }
        />
      </div>

      <div className="min-h-0 flex-1 rounded-3xl border border-line bg-surface/80 p-4">
        <p className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
          Activities by weekday
        </p>
        <div className="h-[min(28vh,220px)] w-full">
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
    <div className="rounded-2xl border border-line/80 bg-background/40 px-4 py-3">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
        {label}
      </p>
      <p className="mt-1 text-base font-extrabold leading-tight text-foreground">
        {value}
      </p>
      {detail ? <p className="mt-1 text-xs text-muted">{detail}</p> : null}
    </div>
  );
}
