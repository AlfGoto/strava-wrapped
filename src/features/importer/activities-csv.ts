import {
  normalizedActivitySchema,
  type NormalizedActivity,
  type SportType,
} from "@/lib/schemas/activity";
import { parseCsv } from "./csv";
import { parseStravaDate } from "./dates";

export type CsvActivity = {
  activity: NormalizedActivity;
  filename?: string;
};

function normalizeLabel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function headerIndexes(headers: readonly string[], aliases: readonly string[]): number[] {
  const wanted = new Set(aliases.map((alias) => normalizeLabel(alias)));
  const indexes: number[] = [];
  headers.forEach((header, index) => {
    if (wanted.has(normalizeLabel(header))) {
      indexes.push(index);
    }
  });
  return indexes;
}

function cell(row: readonly string[], index: number | undefined): string {
  if (index === undefined) {
    return "";
  }
  return row[index] ?? "";
}

function occurrence(row: readonly string[], indexes: readonly number[], nth: number): string {
  return cell(row, indexes[nth]);
}

function firstFilled(row: readonly string[], indexes: readonly number[]): string {
  for (const index of indexes) {
    const value = row[index];
    if (value !== undefined && value.trim() !== "") {
      return value;
    }
  }
  return "";
}

function optionalText(raw: string): string | undefined {
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

function optionalMetric(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return undefined;
  }
  const value = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return value;
}

function mentionsFromDescription(
  description: string,
): { athleteId: string; name: string }[] | undefined {
  if (!description.includes("[strava://athletes/")) {
    return undefined;
  }
  const found = new Map<string, string>();
  const pattern =
    /\[strava:\/\/athletes\/(\d+)\/\d+\](\p{Lu}[\p{L}\p{M}'’\-]*(?:[ \u00A0]+\p{Lu}[\p{L}\p{M}'’\-]*)*)/gu;
  for (const match of description.matchAll(pattern)) {
    const athleteId = match[1];
    const name = match[2];
    if (athleteId === undefined || name === undefined || found.has(athleteId)) {
      continue;
    }
    found.set(athleteId, name);
  }
  if (found.size === 0) {
    return undefined;
  }
  const mentions: { athleteId: string; name: string }[] = [];
  for (const [athleteId, name] of found) {
    mentions.push({ athleteId, name });
  }
  return mentions;
}

function sportTypeFromLabel(label: string): SportType {
  const key = normalizeLabel(label);
  if (
    key === "run" ||
    key === "running" ||
    key === "trail run" ||
    key === "virtual run" ||
    key === "course a pied"
  ) {
    return "running";
  }
  if (
    key === "ride" ||
    key === "cycling" ||
    key === "virtual ride" ||
    key === "e bike ride" ||
    key === "ebike ride" ||
    key === "mountain bike ride" ||
    key === "e mountain bike ride" ||
    key === "gravel ride" ||
    key === "velo" ||
    key === "velo electrique" ||
    key === "vtt"
  ) {
    return "cycling";
  }
  if (key === "walk" || key === "walking" || key === "marche") {
    return "walking";
  }
  if (key === "hike" || key === "hiking" || key === "randonnee") {
    return "hiking";
  }
  if (key === "swim" || key === "swimming" || key === "natation") {
    return "swimming";
  }
  return "other";
}

function distanceMeters(row: readonly string[], indexes: readonly number[]): number | undefined {
  const meters = optionalMetric(occurrence(row, indexes, 1));
  if (meters !== undefined) {
    return meters;
  }
  const kilometers = optionalMetric(occurrence(row, indexes, 0));
  if (kilometers === undefined) {
    return undefined;
  }
  return kilometers * 1000;
}

export function parseActivitiesCsv(text: string): {
  activities: CsvActivity[];
  warnings: number;
} {
  const rows = parseCsv(text);
  const header = rows[0];
  if (header === undefined) {
    throw new Error("activities.csv is empty.");
  }

  const idIndexes = headerIndexes(header, ["Activity ID", "ID de l'activité"]);
  const dateIndexes = headerIndexes(header, ["Activity Date", "Date de l'activité"]);
  if (idIndexes.length === 0 || dateIndexes.length === 0) {
    throw new Error("activities.csv is missing Activity ID or Activity Date columns.");
  }

  const nameIndexes = headerIndexes(header, ["Activity Name", "Nom de l'activité"]);
  const descriptionIndexes = headerIndexes(header, [
    "Activity Description",
    "Description de l'activité",
  ]);
  const typeIndexes = headerIndexes(header, ["Activity Type", "Type d'activité"]);
  const elapsedIndexes = headerIndexes(header, ["Elapsed Time", "Temps écoulé"]);
  const distanceIndexes = headerIndexes(header, ["Distance"]);
  const gearIndexes = headerIndexes(header, [
    "Activity Gear",
    "Matériel utilisé pour l'activité",
  ]);
  const filenameIndexes = headerIndexes(header, ["Filename", "Nom du fichier"]);
  const movingIndexes = headerIndexes(header, ["Moving Time", "Durée de déplacement"]);
  const maxSpeedIndexes = headerIndexes(header, ["Max Speed", "Vitesse max."]);
  const avgSpeedIndexes = headerIndexes(header, ["Average Speed", "Vitesse moyenne"]);
  const elevationIndexes = headerIndexes(header, ["Elevation Gain", "Dénivelé positif"]);
  const maxHrIndexes = headerIndexes(header, [
    "Max Heart Rate",
    "Fréquence cardiaque max.",
  ]);
  const avgHrIndexes = headerIndexes(header, [
    "Average Heart Rate",
    "Fréquence cardiaque moyenne",
  ]);
  const wattsIndexes = headerIndexes(header, ["Average Watts", "Puissance moyenne"]);
  const calorieIndexes = headerIndexes(header, ["Calories"]);

  const activities: CsvActivity[] = [];
  let warnings = 0;

  for (const row of rows.slice(1)) {
    if (!row.some((value) => value.trim() !== "")) {
      continue;
    }
    const id = optionalText(firstFilled(row, idIndexes));
    const startDate = parseStravaDate(firstFilled(row, dateIndexes));
    if (id === undefined || startDate === undefined) {
      warnings += 1;
      continue;
    }

    const maxHrPrimary = occurrence(row, maxHrIndexes, 1);
    const gearName = optionalText(firstFilled(row, gearIndexes));
    const mentions = mentionsFromDescription(firstFilled(row, descriptionIndexes));
    const activity = {
      id,
      sportType: sportTypeFromLabel(firstFilled(row, typeIndexes)),
      startDate,
      name: optionalText(firstFilled(row, nameIndexes)),
      distanceMeters: distanceMeters(row, distanceIndexes),
      movingTimeSeconds: optionalMetric(firstFilled(row, movingIndexes)),
      elapsedTimeSeconds: optionalMetric(firstFilled(row, elapsedIndexes)),
      elevationGainMeters: optionalMetric(firstFilled(row, elevationIndexes)),
      averageSpeedMps: optionalMetric(firstFilled(row, avgSpeedIndexes)),
      maxSpeedMps: optionalMetric(firstFilled(row, maxSpeedIndexes)),
      averageHeartRate: optionalMetric(firstFilled(row, avgHrIndexes)),
      maxHeartRate: optionalMetric(
        maxHrPrimary.trim() === "" ? firstFilled(row, maxHrIndexes) : maxHrPrimary,
      ),
      averagePowerWatts: optionalMetric(firstFilled(row, wattsIndexes)),
      calories: optionalMetric(firstFilled(row, calorieIndexes)),
      equipment: gearName,
      gearName,
      mentions,
    };
    const parsed = normalizedActivitySchema.safeParse(activity);
    if (!parsed.success) {
      warnings += 1;
      continue;
    }
    const filename = optionalText(firstFilled(row, filenameIndexes));
    activities.push(
      filename === undefined
        ? { activity: parsed.data }
        : { activity: parsed.data, filename },
    );
  }

  return { activities, warnings };
}
