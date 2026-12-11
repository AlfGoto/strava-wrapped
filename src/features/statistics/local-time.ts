import type { NormalizedActivity } from "@/lib/schemas/activity";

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

const WEEKDAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const NORTH_SEASONS: Array<"winter" | "spring" | "summer" | "fall"> = [
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "fall",
  "fall",
  "fall",
  "winter",
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

const ISO_OFFSET = /([+-])(\d{2}):(\d{2})$/;

export function parseInstantMs(startDate: string): number {
  if (!startDate.includes("T")) {
    return Date.parse(`${startDate}T00:00:00Z`);
  }
  if (startDate.endsWith("Z") || startDate.endsWith("z") || ISO_OFFSET.test(startDate)) {
    return Date.parse(startDate);
  }
  return Date.parse(`${startDate}Z`);
}

export function offsetMinutesFromIso(startDate: string): number | undefined {
  if (startDate.endsWith("Z") || startDate.endsWith("z")) {
    return 0;
  }
  const match = ISO_OFFSET.exec(startDate);
  if (!match) {
    return undefined;
  }
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

function localDateTimeFromParts(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): LocalDateTime {
  const jsWeekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return {
    year,
    month,
    day,
    hour,
    minute,
    isoWeekday: jsWeekday === 0 ? 7 : jsWeekday,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

function localFromUtcParts(localMs: number): LocalDateTime {
  const local = new Date(localMs);
  return localDateTimeFromParts(
    local.getUTCFullYear(),
    local.getUTCMonth() + 1,
    local.getUTCDate(),
    local.getUTCHours(),
    local.getUTCMinutes(),
  );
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
    let year = Number.NaN;
    let month = Number.NaN;
    let day = Number.NaN;
    let hour = Number.NaN;
    let minute = Number.NaN;
    for (const part of parts) {
      if (part.type === "year") year = Number(part.value);
      if (part.type === "month") month = Number(part.value);
      if (part.type === "day") day = Number(part.value);
      if (part.type === "hour") hour = Number(part.value);
      if (part.type === "minute") minute = Number(part.value);
    }
    if (
      Number.isNaN(year) ||
      Number.isNaN(month) ||
      Number.isNaN(day) ||
      Number.isNaN(hour) ||
      Number.isNaN(minute)
    ) {
      return undefined;
    }
    return localDateTimeFromParts(year, month, day, hour, minute);
  } catch {
    return undefined;
  }
}

export function getLocalDateTime(activity: NormalizedActivity): LocalDateTime {
  const instantMs = parseInstantMs(activity.startDate);
  if (Number.isNaN(instantMs)) {
    throw new Error(`Invalid startDate: ${activity.startDate}`);
  }

  if (activity.utcOffsetMinutes !== undefined) {
    return localFromUtcParts(instantMs + activity.utcOffsetMinutes * 60_000);
  }

  if (activity.timezone !== undefined) {
    const fromZone = localFromTimeZone(instantMs, activity.timezone);
    if (!fromZone) {
      throw new Error(`Invalid timezone: ${activity.timezone}`);
    }
    return fromZone;
  }

  const isoOffset = offsetMinutesFromIso(activity.startDate);
  if (isoOffset !== undefined) {
    return localFromUtcParts(instantMs + isoOffset * 60_000);
  }

  return localFromUtcParts(instantMs);
}

export function weekdayLabel(isoWeekday: number): string {
  return WEEKDAY_LABELS[isoWeekday - 1] ?? "Sunday";
}

export function weekStartDateKey(local: LocalDateTime): string {
  const utc = Date.UTC(local.year, local.month - 1, local.day);
  const mondayMs = utc - (local.isoWeekday - 1) * 86_400_000;
  const monday = new Date(mondayMs);
  return `${monday.getUTCFullYear()}-${pad2(monday.getUTCMonth() + 1)}-${pad2(monday.getUTCDate())}`;
}

export function seasonOf(month: number): "winter" | "spring" | "summer" | "fall" {
  return NORTH_SEASONS[month - 1] ?? "fall";
}

export function diffDays(dateKeyA: string, dateKeyB: string): number {
  const start = dateKeyA.split("-");
  const end = dateKeyB.split("-");
  const startUtc = Date.UTC(
    Number(start[0]),
    Number(start[1]) - 1,
    Number(start[2]),
  );
  const endUtc = Date.UTC(Number(end[0]), Number(end[1]) - 1, Number(end[2]));
  return Math.round((endUtc - startUtc) / 86_400_000);
}
