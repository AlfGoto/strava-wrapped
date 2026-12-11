import { trackLengthMeters } from "@/features/geography/geo";
import type { NormalizedActivity, SportType } from "@/lib/schemas/activity";
import type { CommunityTotals } from "@/lib/types/wrapped";

const CREW_BY_SLOT: ({ athleteId: string; name: string }[] | undefined)[] = [
  [
    { athleteId: "91001", name: "Alex" },
    { athleteId: "91002", name: "Sam" },
  ],
  [{ athleteId: "91001", name: "Alex" }],
  [{ athleteId: "91003", name: "Morgan" }],
  undefined,
];

export const EXAMPLE_GEAR_TYPES: Readonly<Record<string, "shoe" | "bike">> = {
  "Daily trainers": "shoe",
  "Race flats": "shoe",
  "Hiking boots": "shoe",
  "Road bike": "bike",
  "Town bike": "bike",
};

export const EXAMPLE_COMMUNITY: CommunityTotals = {
  kudosGiven: 186,
  likesGiven: 24,
  commentsWritten: 53,
};

function gearNameFor(sportType: SportType, startDate: string, ordinal: number): string {
  if (sportType === "running" && ordinal % 40 === 0) {
    return "Race flats";
  }
  if (sportType === "cycling") {
    if (startDate.slice(5, 7) === "06") {
      return "Town bike";
    }
    return "Road bike";
  }
  if (sportType === "hiking") {
    return "Hiking boots";
  }
  return "Daily trainers";
}

function withExampleSocial(activity: NormalizedActivity, ordinal: number): NormalizedActivity {
  const gearName = gearNameFor(activity.sportType, activity.startDate, ordinal);
  const mentions = CREW_BY_SLOT[ordinal % 4];
  if (mentions === undefined) {
    return { ...activity, gearName };
  }
  return { ...activity, gearName, mentions };
}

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
  activities.push(
    withExampleSocial(
      {
        id: `example-${activities.length + 1}`,
        name: `Example ${sportType}`,
        sportType,
        startDate,
        distanceMeters,
        movingTimeSeconds,
        elevationGainMeters,
      },
      activities.length,
    ),
  );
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

  const vincennes = densify([
    { lat: 48.8302, lon: 2.4378 },
    { lat: 48.8344, lon: 2.4486 },
    { lat: 48.8396, lon: 2.4512 },
    { lat: 48.8432, lon: 2.4424 },
    { lat: 48.84, lon: 2.4326 },
    { lat: 48.8348, lon: 2.4292 },
    { lat: 48.8302, lon: 2.4378 },
  ]);
  const seine = densify([
    { lat: 48.8462, lon: 2.3694 },
    { lat: 48.8522, lon: 2.3568 },
    { lat: 48.8584, lon: 2.3462 },
    { lat: 48.8622, lon: 2.3348 },
    { lat: 48.8566, lon: 2.3412 },
    { lat: 48.8494, lon: 2.3588 },
    { lat: 48.8462, lon: 2.3694 },
  ]);
  const chamonix = densify([
    { lat: 45.9232, lon: 6.8694 },
    { lat: 45.9164, lon: 6.8822 },
    { lat: 45.9088, lon: 6.8964 },
    { lat: 45.9016, lon: 6.9108 },
  ]);
  const barcelona = densify([
    { lat: 41.3784, lon: 2.1924 },
    { lat: 41.3848, lon: 2.1972 },
    { lat: 41.3912, lon: 2.1946 },
    { lat: 41.3964, lon: 2.1858 },
  ]);

  for (let index = 0; index < 8; index += 1) {
    pushTracked(
      activities,
      "running",
      isoUtc(2024, 5, 4 + index, 7),
      45,
      nudge(vincennes, index),
    );
  }
  for (let index = 0; index < 3; index += 1) {
    pushTracked(
      activities,
      "running",
      isoUtc(2024, 6, 8 + index * 2, 18),
      30,
      nudge(seine, index),
    );
  }
  for (let index = 0; index < 3; index += 1) {
    pushTracked(
      activities,
      "hiking",
      isoUtc(2024, 7, 6 + index * 7, 8),
      940,
      nudge(chamonix, index),
    );
  }
  for (let index = 0; index < 2; index += 1) {
    pushTracked(
      activities,
      "running",
      isoUtc(2024, 9, 3 + index * 4, 9),
      25,
      nudge(barcelona, index),
    );
  }

  return activities;
}

function densify(
  points: { lat: number; lon: number }[],
): { lat: number; lon: number }[] {
  const result: { lat: number; lon: number }[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    if (start === undefined || end === undefined) {
      continue;
    }
    for (let step = 0; step < 4; step += 1) {
      const t = step / 4;
      result.push({
        lat: start.lat + (end.lat - start.lat) * t,
        lon: start.lon + (end.lon - start.lon) * t,
      });
    }
  }
  const last = points[points.length - 1];
  if (last !== undefined) {
    result.push(last);
  }
  return result;
}

function nudge(
  points: { lat: number; lon: number }[],
  index: number,
): { lat: number; lon: number }[] {
  const latShift = index * 0.00008;
  const lonShift = index * 0.00005;
  return points.map((point) => ({
    lat: point.lat + latShift,
    lon: point.lon + lonShift,
  }));
}

function pushTracked(
  activities: NormalizedActivity[],
  sportType: SportType,
  startDate: string,
  elevationGainMeters: number,
  track: { lat: number; lon: number }[],
): void {
  const distanceMeters = Math.round(trackLengthMeters(track));
  activities.push(
    withExampleSocial(
      {
        id: `example-${activities.length + 1}`,
        name: `Example ${sportType}`,
        sportType,
        startDate,
        distanceMeters,
        movingTimeSeconds: Math.max(1, Math.round(distanceMeters / 3)),
        elevationGainMeters,
        gpsTrack: track,
      },
      activities.length,
    ),
  );
}

export const EXAMPLE_ACTIVITIES = buildExampleActivities();
