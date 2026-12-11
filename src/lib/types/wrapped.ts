import type { GeographySummary } from "@/features/geography";
import type { SportType } from "@/lib/schemas/activity";

export type AllTimeTotals = {
  activityCount: number;
  distanceMeters?: number;
  movingTimeSeconds?: number;
  elevationGainMeters?: number;
  distinctActiveDays: number;
  distinctSports: number;
  firstActivityStartDate?: string;
  lastActivityStartDate?: string;
  firstLocalDateKey?: string;
  lastLocalDateKey?: string;
};

export type SportBreakdown = {
  sportType: SportType;
  activityCount: number;
  distanceMeters?: number;
  movingTimeSeconds?: number;
  elevationGainMeters?: number;
  sharePercent: number;
};

export type MonthCount = {
  year: number;
  month: number;
  activityCount: number;
};

export type WeekdayCount = {
  isoWeekday: number;
  label: string;
  activityCount: number;
};

export type HourCount = {
  hour: number;
  activityCount: number;
};

export type SeasonName = "winter" | "spring" | "summer" | "fall";

export type SeasonCount = {
  season: SeasonName;
  activityCount: number;
};

export type YearVolume = {
  year: number;
  activityCount: number;
  distanceMeters?: number;
  movingTimeSeconds?: number;
};

export type YearlyEvolution = {
  years: YearVolume[];
  biggestYear?: YearVolume;
};

export type TimeOfDayProfile =
  | "early-bird"
  | "midday"
  | "evening"
  | "night-owl"
  | "mixed";

export type CalendarRhythm = {
  mostActiveMonth?: MonthCount;
  monthlyDistribution: MonthCount[];
  favoriteWeekday?: WeekdayCount;
  weekdayDistribution: WeekdayCount[];
  favoriteHour?: HourCount;
  hourDistribution: HourCount[];
  timeOfDayProfile?: TimeOfDayProfile;
  longestStreakDays: number;
  mostActiveWeek?: { weekStartDate: string; activityCount: number };
  seasonalDistribution: SeasonCount[];
  favoriteSeason?: SeasonCount;
};

export type ActivityMetricRecord = {
  activityId: string;
  value: number;
};

export type DayRecord = {
  dateKey: string;
  activityCount: number;
  distanceMeters?: number;
};

export type MonthRecord = {
  year: number;
  month: number;
  activityCount: number;
  distanceMeters?: number;
  elevationGainMeters?: number;
};

export type SportRecords = {
  sportType: SportType;
  longestDistance?: ActivityMetricRecord;
  fastestAverageSpeed?: ActivityMetricRecord;
  longestMovingTime?: ActivityMetricRecord;
  biggestElevationGain?: ActivityMetricRecord;
  highestAveragePower?: ActivityMetricRecord;
  highestAverageHeartRate?: ActivityMetricRecord;
};

export type PersonalRecords = {
  mostActiveDay?: DayRecord;
  biggestMonth?: MonthRecord;
  longestDuration?: ActivityMetricRecord;
  biggestElevationGain?: ActivityMetricRecord;
  bySport: SportRecords[];
};

export type MonthElevation = {
  year: number;
  month: number;
  elevationGainMeters?: number;
};

export type PeakEquivalent = {
  name: string;
  heightMeters: number;
  times: number;
};

export type ElevationComparisons = {
  totalElevationGainMeters?: number;
  biggestClimb?: ActivityMetricRecord;
  averageElevationGainMeters?: number;
  monthlyElevation: MonthElevation[];
  peakEquivalents: PeakEquivalent[];
};

export type InsightEvidence = {
  label: string;
  value: string;
};

export type AthleteInsight = {
  id: string;
  title: string;
  description: string;
  evidence: InsightEvidence[];
};

export type GearKind = "shoe" | "bike" | "gear";

export type GearRank = {
  name: string;
  kind: GearKind;
  activityCount: number;
  distanceMeters?: number;
  movingTimeSeconds?: number;
};

export type GearSummary = {
  ranking: GearRank[];
};

export type CrewMate = {
  athleteId: string;
  name: string;
  activityCount: number;
  distanceMeters?: number;
};

export type CommunityTotals = {
  kudosGiven: number;
  likesGiven: number;
  commentsWritten: number;
};

export type SocialSummary = CommunityTotals & {
  crew: CrewMate[];
};

export type WrappedSummary = {
  totals: AllTimeTotals;
  sports: SportBreakdown[];
  calendar: CalendarRhythm;
  yearly: YearlyEvolution;
  records: PersonalRecords;
  comparisons: ElevationComparisons;
  insights: AthleteInsight[];
  geography?: GeographySummary;
  gear?: GearSummary;
  social?: SocialSummary;
};
