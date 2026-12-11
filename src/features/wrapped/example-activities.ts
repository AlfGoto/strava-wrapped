import type { NormalizedActivity, SportType } from "@/lib/schemas/activity";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function isoUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
): string {
  return `${year}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:00:00Z`;
}

function utcWeekday(year: number, month: number, day: number): number {
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  if (dayOfWeek === 0) {
    return 7;
  }
  return dayOfWeek;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pushActivity(
  activities: NormalizedActivity[],
  sportType: SportType,
  startDate: string,
  distanceMeters: number,
  movingTimeSeconds: number,
  elevationGainMeters: number,
): void {
  activities.push({
    id: `example-${activities.length + 1}`,
    name: `Example ${sportType}`,
    sportType,
    startDate,
    distanceMeters,
    movingTimeSeconds,
    elevationGainMeters,
  });
}

function buildExampleActivities(): NormalizedActivity[] {
  const activities: NormalizedActivity[] = [];

  for (let year = 2021; year <= 2025; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      if (year === 2025 && month > 9) {
        break;
      }
      const lastDay = daysInMonth(year, month);
      for (let day = 1; day <= lastDay; day += 1) {
        const weekday = utcWeekday(year, month, day);
        if (weekday === 2 || weekday === 4) {
          pushActivity(
            activities,
            "running",
            isoUtc(year, month, day, 7),
            8200,
            2460,
            95,
          );
        }
        if (weekday === 6) {
          pushActivity(
            activities,
            "cycling",
            isoUtc(year, month, day, 9),
            42000,
            5400,
            380,
          );
        }
        if (weekday === 7 && day <= 7) {
          pushActivity(
            activities,
            "hiking",
            isoUtc(year, month, day, 8),
            14000,
            14400,
            720,
          );
        }
      }
    }
  }

  for (let day = 1; day <= 12; day += 1) {
    pushActivity(
      activities,
      "running",
      isoUtc(2024, 4, day, 18),
      5500,
      1800,
      60,
    );
  }

  for (let day = 3; day <= 28; day += 2) {
    pushActivity(
      activities,
      "cycling",
      isoUtc(2023, 6, day, 17),
      28000,
      3600,
      220,
    );
  }

  return activities;
}

export const EXAMPLE_ACTIVITIES = buildExampleActivities();
