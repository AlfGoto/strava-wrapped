import { z } from "zod";
import { sportTypeSchema } from "./activity";

const activityMetricRecordSchema = z.object({
  activityId: z.string(),
  value: z.number(),
});

const monthCountSchema = z.object({
  year: z.number(),
  month: z.number(),
  activityCount: z.number(),
});

export const wrappedSummarySchema = z.object({
  totals: z.object({
    activityCount: z.number(),
    distanceMeters: z.number().optional(),
    movingTimeSeconds: z.number().optional(),
    elevationGainMeters: z.number().optional(),
    distinctActiveDays: z.number(),
    distinctSports: z.number(),
    firstActivityStartDate: z.string().optional(),
    lastActivityStartDate: z.string().optional(),
    firstLocalDateKey: z.string().optional(),
    lastLocalDateKey: z.string().optional(),
  }),
  sports: z.array(
    z.object({
      sportType: sportTypeSchema,
      activityCount: z.number(),
      distanceMeters: z.number().optional(),
      movingTimeSeconds: z.number().optional(),
      elevationGainMeters: z.number().optional(),
      sharePercent: z.number(),
    }),
  ),
  calendar: z.object({
    mostActiveMonth: monthCountSchema.optional(),
    monthlyDistribution: z.array(monthCountSchema),
    favoriteWeekday: z
      .object({
        isoWeekday: z.number(),
        label: z.string(),
        activityCount: z.number(),
      })
      .optional(),
    weekdayDistribution: z.array(
      z.object({
        isoWeekday: z.number(),
        label: z.string(),
        activityCount: z.number(),
      }),
    ),
    favoriteHour: z
      .object({
        hour: z.number(),
        activityCount: z.number(),
      })
      .optional(),
    hourDistribution: z.array(
      z.object({
        hour: z.number(),
        activityCount: z.number(),
      }),
    ),
    timeOfDayProfile: z
      .enum(["early-bird", "midday", "evening", "night-owl", "mixed"])
      .optional(),
    longestStreakDays: z.number(),
    mostActiveWeek: z
      .object({
        weekStartDate: z.string(),
        activityCount: z.number(),
      })
      .optional(),
    seasonalDistribution: z.array(
      z.object({
        season: z.enum(["winter", "spring", "summer", "fall"]),
        activityCount: z.number(),
      }),
    ),
  }),
  records: z.object({
    mostActiveDay: z
      .object({
        dateKey: z.string(),
        activityCount: z.number(),
        distanceMeters: z.number().optional(),
      })
      .optional(),
    biggestMonth: z
      .object({
        year: z.number(),
        month: z.number(),
        activityCount: z.number(),
        distanceMeters: z.number().optional(),
        elevationGainMeters: z.number().optional(),
      })
      .optional(),
    longestDuration: activityMetricRecordSchema.optional(),
    biggestElevationGain: activityMetricRecordSchema.optional(),
    bySport: z.array(
      z.object({
        sportType: sportTypeSchema,
        longestDistance: activityMetricRecordSchema.optional(),
        fastestAverageSpeed: activityMetricRecordSchema.optional(),
        longestMovingTime: activityMetricRecordSchema.optional(),
        biggestElevationGain: activityMetricRecordSchema.optional(),
        highestAveragePower: activityMetricRecordSchema.optional(),
        highestAverageHeartRate: activityMetricRecordSchema.optional(),
      }),
    ),
  }),
  comparisons: z.object({
    totalElevationGainMeters: z.number().optional(),
    biggestClimb: activityMetricRecordSchema.optional(),
    averageElevationGainMeters: z.number().optional(),
    monthlyElevation: z.array(
      z.object({
        year: z.number(),
        month: z.number(),
        elevationGainMeters: z.number().optional(),
      }),
    ),
    peakEquivalents: z.array(
      z.object({
        name: z.string(),
        heightMeters: z.number(),
        times: z.number(),
      }),
    ),
  }),
  insights: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      evidence: z.array(
        z.object({
          label: z.string(),
          value: z.string(),
        }),
      ),
    }),
  ),
});
