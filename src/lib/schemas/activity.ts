import { z } from "zod";

export const sportTypeSchema = z.enum([
  "running",
  "cycling",
  "swimming",
  "hiking",
  "walking",
  "other",
]);

export const SPORT_TYPES = sportTypeSchema.options;

export const gpsPointSchema = z.object({
  lat: z.number().finite(),
  lon: z.number().finite(),
  elevationMeters: z.number().finite().optional(),
  timestamp: z.string().optional(),
});

function isValidStartDate(value: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
  }
  if (
    /[zZ]$/.test(value) ||
    /[+-]\d{2}:\d{2}$/.test(value) ||
    /[+-]\d{4}$/.test(value)
  ) {
    return !Number.isNaN(Date.parse(value));
  }
  return !Number.isNaN(Date.parse(`${value}Z`));
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

const nonNegative = z.number().finite().nonnegative();

export const normalizedActivitySchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  sportType: sportTypeSchema,
  startDate: z.string().min(1).refine(isValidStartDate, "Invalid startDate"),
  utcOffsetMinutes: z.number().finite().min(-720).max(840).optional(),
  timezone: z.string().min(1).refine(isValidTimeZone, "Invalid timezone").optional(),
  distanceMeters: nonNegative.optional(),
  movingTimeSeconds: nonNegative.optional(),
  elapsedTimeSeconds: nonNegative.optional(),
  elevationGainMeters: nonNegative.optional(),
  averageSpeedMps: nonNegative.optional(),
  maxSpeedMps: nonNegative.optional(),
  averageHeartRate: nonNegative.optional(),
  maxHeartRate: nonNegative.optional(),
  averageCadence: nonNegative.optional(),
  averagePowerWatts: nonNegative.optional(),
  calories: nonNegative.optional(),
  temperatureCelsius: z.number().finite().optional(),
  equipment: z.string().optional(),
  gpsTrack: z.array(gpsPointSchema).optional(),
});

export const normalizedActivityListSchema = z.array(normalizedActivitySchema);

export type SportType = z.infer<typeof sportTypeSchema>;
export type GpsPoint = z.infer<typeof gpsPointSchema>;
export type NormalizedActivity = z.infer<typeof normalizedActivitySchema>;
