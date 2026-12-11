import { z } from "zod";

export const sportTypeSchema = z.enum([
  "running",
  "cycling",
  "swimming",
  "hiking",
  "walking",
  "other",
]);

export const gpsPointSchema = z.object({
  lat: z.number().finite(),
  lon: z.number().finite(),
  elevationMeters: z.number().finite().optional(),
  timestamp: z.string().optional(),
});

export const normalizedActivitySchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  sportType: sportTypeSchema,
  startDate: z.string().min(1),
  utcOffsetMinutes: z.number().finite().optional(),
  timezone: z.string().min(1).optional(),
  distanceMeters: z.number().finite().optional(),
  movingTimeSeconds: z.number().finite().optional(),
  elapsedTimeSeconds: z.number().finite().optional(),
  elevationGainMeters: z.number().finite().optional(),
  averageSpeedMps: z.number().finite().optional(),
  maxSpeedMps: z.number().finite().optional(),
  averageHeartRate: z.number().finite().optional(),
  maxHeartRate: z.number().finite().optional(),
  averageCadence: z.number().finite().optional(),
  averagePowerWatts: z.number().finite().optional(),
  calories: z.number().finite().optional(),
  temperatureCelsius: z.number().finite().optional(),
  equipment: z.string().optional(),
  gpsTrack: z.array(gpsPointSchema).optional(),
});

export const normalizedActivityListSchema = z.array(normalizedActivitySchema);
