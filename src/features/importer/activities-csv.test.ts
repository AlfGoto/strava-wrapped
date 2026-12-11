import { describe, expect, it } from "vitest";
import { parseActivitiesCsv } from "./activities-csv";

function headers(kind: "en" | "fr"): string[] {
  const columns =
    kind === "en"
      ? [
          "Activity ID",
          "Activity Date",
          "Activity Name",
          "Activity Type",
          "Activity Description",
          "Elapsed Time",
          "Distance",
          "Max Heart Rate",
          "Relative Effort",
          "Commute",
          "Activity Private Note",
          "Activity Gear",
          "Filename",
          "Athlete Weight",
          "Bike Weight",
          "Elapsed Time",
          "Moving Time",
          "Distance",
          "Max Speed",
          "Average Speed",
          "Elevation Gain",
        ]
      : [
          "ID de l'activité",
          "Date de l'activité",
          "Nom de l'activité",
          "Type d'activité",
          "Description de l'activité",
          "Temps écoulé",
          "Distance",
          "Fréquence cardiaque max.",
          "Effort relatif",
          "Trajet",
          "Note",
          "Matériel utilisé pour l'activité",
          "Nom du fichier",
          "Poids",
          "Poids vélo",
          "Temps écoulé",
          "Durée de déplacement",
          "Distance",
          "Vitesse max.",
          "Vitesse moyenne",
          "Dénivelé positif",
        ];
  while (columns.length < 30) {
    columns.push(`Extra ${columns.length}`);
  }
  columns.push(
    kind === "en" ? "Max Heart Rate" : "Fréquence cardiaque max.",
    kind === "en" ? "Average Heart Rate" : "Fréquence cardiaque moyenne",
    "Max Watts",
    kind === "en" ? "Average Watts" : "Puissance moyenne",
    "Calories",
  );
  return columns;
}

function line(values: string[]): string {
  return values
    .map((value) => `"${value.replaceAll('"', '""')}"`)
    .join(",");
}

function blankRow(): string[] {
  return headers("en").map(() => "");
}

describe("parseActivitiesCsv", () => {
  it("reads duplicate Distance in meters and keeps empty cells undefined", () => {
    const row = blankRow();
    row[0] = "100";
    row[1] = "Oct 12, 2023, 6:45:12 AM";
    row[2] = "Morning";
    row[3] = "Run";
    row[4] = 'He said "hi"\nand kept going';
    row[5] = "";
    row[6] = "1,5";
    row[7] = "180";
    row[11] = "";
    row[12] = "activities/100.gpx";
    row[16] = "0";
    row[17] = "999.0";
    row[30] = "150";
    const parsed = parseActivitiesCsv(`${line(headers("en"))}\n${line(row)}\n`);
    expect(parsed.warnings).toBe(0);
    const activity = parsed.activities[0]?.activity;
    expect(activity?.distanceMeters).toBe(999);
    expect(activity?.elapsedTimeSeconds).toBeUndefined();
    expect(activity?.movingTimeSeconds).toBe(0);
    expect(activity?.maxHeartRate).toBe(150);
    expect(activity?.gearName).toBeUndefined();
    expect(activity?.mentions).toBeUndefined();
    expect(activity?.averageSpeedMps).toBeUndefined();
    expect(activity?.calories).toBeUndefined();
    expect(parsed.activities[0]?.filename).toBe("activities/100.gpx");
  });

  it("falls back to the first Distance column, in kilometres, when meters are empty", () => {
    const row = blankRow();
    row[0] = "101";
    row[1] = "2023-10-12T06:45:12Z";
    row[3] = "Ride";
    row[6] = "10,04";
    row[17] = "";
    const parsed = parseActivitiesCsv(`${line(headers("en"))}\n${line(row)}\n`);
    expect(parsed.activities[0]?.activity.distanceMeters).toBe(10040);
    expect(parsed.activities[0]?.activity.sportType).toBe("cycling");
  });

  it("maps French and English sport labels and French dates", () => {
    const cases: Array<[string, string]> = [
      ["Course à pied", "running"],
      ["Run", "running"],
      ["Vélo", "cycling"],
      ["Ride", "cycling"],
      ["Marche", "walking"],
      ["Walk", "walking"],
      ["Randonnée", "hiking"],
      ["Hike", "hiking"],
      ["Natation", "swimming"],
      ["Swim", "swimming"],
      ["Entraînement aux poids", "other"],
      ["Weight Training", "other"],
      ["Workout", "other"],
    ];
    const body = cases.map(([label], index) => {
      const row = headers("fr").map(() => "");
      row[0] = String(200 + index);
      row[1] = "8 déc. 2026, 11:12:42";
      row[2] = "Séance";
      row[3] = label;
      row[11] = "Shoes";
      return line(row);
    });
    const parsed = parseActivitiesCsv(
      `\uFEFF${line(headers("fr"))}\n${body.join("\n")}\n`,
    );
    expect(parsed.warnings).toBe(0);
    expect(parsed.activities.map((item) => item.activity.sportType)).toEqual(
      cases.map(([, sport]) => sport),
    );
    expect(parsed.activities[0]?.activity.startDate).toBe("2026-12-08T11:12:42Z");
    expect(parsed.activities[0]?.activity.gearName).toBe("Shoes");
    expect(parsed.activities[0]?.activity.name).toBe("Séance");
  });

  it("extracts Strava athlete mentions in French and English and dedupes one activity", () => {
    const english = blankRow();
    english[0] = "1";
    english[1] = "Oct 12, 2023, 6:45:12 AM";
    english[3] = "Run";
    english[4] =
      "Warmup with [strava://athletes/101/11]Alex Rivera then [strava://athletes/202/3]Sam. Again [strava://athletes/101/11]Alex Rivera today";
    const french = headers("fr").map(() => "");
    french[0] = "2";
    french[1] = "8 déc. 2026, 11:12:42";
    french[3] = "Vélo";
    french[4] =
      "Sortie avec [strava://athletes/303/10]Zoé Martin, [strava://athletes/404/8]Jean-Luc et [strava://athletes/303/10]Zoé Martin";
    const englishParsed = parseActivitiesCsv(`${line(headers("en"))}\n${line(english)}\n`);
    const frenchParsed = parseActivitiesCsv(`${line(headers("fr"))}\n${line(french)}\n`);
    expect(englishParsed.activities[0]?.activity.mentions).toEqual([
      { athleteId: "101", name: "Alex Rivera" },
      { athleteId: "202", name: "Sam" },
    ]);
    expect(frenchParsed.activities[0]?.activity.mentions).toEqual([
      { athleteId: "303", name: "Zoé Martin" },
      { athleteId: "404", name: "Jean-Luc" },
    ]);
  });

  it("reads mention names from N even when the next words would fool a capital heuristic", () => {
    const row = blankRow();
    row[0] = "3";
    row[1] = "Oct 12, 2023, 6:45:12 AM";
    row[3] = "Run";
    row[4] = [
      "[strava://athletes/1/4]Alex Great day",
      "[strava://athletes/2/14]Marie de Vries",
      "[strava://athletes/3/7]jdupont",
      "[strava://athletes/4/7]Team 42",
      "[strava://athletes/5/0]Skip",
      "[strava://athletes/6/20]Short",
    ].join(" ");
    const parsed = parseActivitiesCsv(`${line(headers("en"))}\n${line(row)}\n`);
    expect(parsed.activities[0]?.activity.mentions).toEqual([
      { athleteId: "1", name: "Alex" },
      { athleteId: "2", name: "Marie de Vries" },
      { athleteId: "3", name: "jdupont" },
      { athleteId: "4", name: "Team 42" },
      { athleteId: "6", name: "Short" },
    ]);
  });

  it("skips a row with an empty id without turning blanks into zero", () => {
    const good = blankRow();
    good[0] = "1";
    good[1] = "Oct 12, 2023, 6:45:12 AM";
    good[3] = "Walk";
    const bad = blankRow();
    bad[1] = "Oct 12, 2023, 6:45:12 AM";
    bad[3] = "Run";
    bad[6] = "";
    const parsed = parseActivitiesCsv(
      `${line(headers("en"))}\n${line(good)}\n${line(bad)}\n`,
    );
    expect(parsed.activities).toHaveLength(1);
    expect(parsed.warnings).toBe(1);
    expect(parsed.activities[0]?.activity.distanceMeters).toBeUndefined();
  });
});
