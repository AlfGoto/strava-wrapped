export type SportType =
  | "running"
  | "cycling"
  | "swimming"
  | "hiking"
  | "walking"
  | "other";

export const SPORT_TYPES: SportType[] = [
  "running",
  "cycling",
  "swimming",
  "hiking",
  "walking",
  "other",
];

export type GpsPoint = {
  lat: number;
  lon: number;
  elevationMeters?: number;
  timestamp?: string;
};

export type NormalizedActivity = {
  id: string;
  name?: string;
  sportType: SportType;
  startDate: string;
  utcOffsetMinutes?: number;
  timezone?: string;
  distanceMeters?: number;
  movingTimeSeconds?: number;
  elapsedTimeSeconds?: number;
  elevationGainMeters?: number;
  averageSpeedMps?: number;
  maxSpeedMps?: number;
  averageHeartRate?: number;
  maxHeartRate?: number;
  averageCadence?: number;
  averagePowerWatts?: number;
  calories?: number;
  temperatureCelsius?: number;
  equipment?: string;
  gpsTrack?: GpsPoint[];
};
