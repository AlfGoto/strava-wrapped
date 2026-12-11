import type { NormalizedActivity } from "@/lib/types/activity";

export type LocalDateTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  isoWeekday: number;
  dateKey: string;
};

export type TimedActivity = {
  activity: NormalizedActivity;
  local: LocalDateTime;
};

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function parseInstantMs(startDate: string): number {
  if (
    /[zZ]$/.test(startDate) ||
    /[+-]\d{2}:\d{2}$/.test(startDate) ||
    /[+-]\d{4}$/.test(startDate)
  ) {
    return Date.parse(startDate);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return Date.parse(`${startDate}T00:00:00Z`);
  }
  return Date.parse(`${startDate}Z`);
}

export function offsetMinutesFromIso(startDate: string): number | undefined {
  if (/[zZ]$/.test(startDate)) {
    return 0;
  }
  const match = /([+-])(\d{2}):?(\d{2})$/.exec(startDate);
  if (!match) {
    return undefined;
  }
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

function localFromUtcParts(localMs: number): LocalDateTime {
  const local = new Date(localMs);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth() + 1;
  const day = local.getUTCDate();
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  const jsWeekday = local.getUTCDay();
  const isoWeekday = jsWeekday === 0 ? 7 : jsWeekday;
  return {
    year,
    month,
    day,
    hour,
    minute,
    isoWeekday,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string | undefined {
  for (const part of parts) {
    if (part.type === type) {
      return part.value;
    }
  }
  return undefined;
}

function localFromTimeZone(
  instantMs: number,
  timeZone: string,
): LocalDateTime | undefined {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instantMs));
    const year = Number(partValue(parts, "year"));
    const month = Number(partValue(parts, "month"));
    const day = Number(partValue(parts, "day"));
    const hour = Number(partValue(parts, "hour"));
    const minute = Number(partValue(parts, "minute"));
    if (
      Number.isNaN(year) ||
      Number.isNaN(month) ||
      Number.isNaN(day) ||
      Number.isNaN(hour) ||
      Number.isNaN(minute)
    ) {
      return undefined;
    }
    const jsWeekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const isoWeekday = jsWeekday === 0 ? 7 : jsWeekday;
    return {
      year,
      month,
      day,
      hour,
      minute,
      isoWeekday,
      dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
    };
  } catch {
    return undefined;
  }
}

export function getLocalDateTime(activity: NormalizedActivity): LocalDateTime {
  const instantMs = parseInstantMs(activity.startDate);
  const safeInstant = Number.isNaN(instantMs) ? 0 : instantMs;

  if (activity.utcOffsetMinutes !== undefined) {
    return localFromUtcParts(safeInstant + activity.utcOffsetMinutes * 60_000);
  }

  if (activity.timezone !== undefined) {
    const fromZone = localFromTimeZone(safeInstant, activity.timezone);
    if (fromZone) {
      return fromZone;
    }
  }

  const isoOffset = offsetMinutesFromIso(activity.startDate);
  if (isoOffset !== undefined) {
    return localFromUtcParts(safeInstant + isoOffset * 60_000);
  }

  return localFromUtcParts(safeInstant);
}

export function weekdayLabel(isoWeekday: number): string {
  if (isoWeekday === 1) return "Monday";
  if (isoWeekday === 2) return "Tuesday";
  if (isoWeekday === 3) return "Wednesday";
  if (isoWeekday === 4) return "Thursday";
  if (isoWeekday === 5) return "Friday";
  if (isoWeekday === 6) return "Saturday";
  return "Sunday";
}

export function weekStartDateKey(local: LocalDateTime): string {
  const utc = Date.UTC(local.year, local.month - 1, local.day);
  const mondayMs = utc - (local.isoWeekday - 1) * 86_400_000;
  const monday = new Date(mondayMs);
  return `${monday.getUTCFullYear()}-${pad2(monday.getUTCMonth() + 1)}-${pad2(monday.getUTCDate())}`;
}

export function seasonOf(month: number): "winter" | "spring" | "summer" | "fall" {
  if (month === 12 || month === 1 || month === 2) return "winter";
  if (month === 3 || month === 4 || month === 5) return "spring";
  if (month === 6 || month === 7 || month === 8) return "summer";
  return "fall";
}
