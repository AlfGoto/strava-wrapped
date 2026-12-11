import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { parseArchive } from "./parse-archive";

const csv = [
  '"Activity ID","Activity Date","Activity Name","Activity Type","Activity Description","Elapsed Time","Distance","Filename"',
  '"100","Oct 12, 2023, 6:45:12 AM","Loop","Run","A\nnote","400","1,2","activities/100.gpx"',
  '"200","Nov 2, 2023, 7:00:00 AM","Bad","Ride","","100","","activities/bad.gpx"',
].join("\n");

const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1"><trk><trkseg>
  <trkpt lat="48.8566" lon="2.3522"><ele>35</ele><time>2023-10-12T06:45:12Z</time></trkpt>
  <trkpt lat="48.8576" lon="2.3522"><ele>36</ele><time>2023-10-12T06:45:22Z</time></trkpt>
  <trkpt lat="48.8576" lon="2.3540"><ele>40</ele><time>2023-10-12T06:45:32Z</time></trkpt>
</trkseg></trk></gpx>`;

function archive(prefix: string): Uint8Array {
  const key = (path: string) => (prefix === "" ? path : `${prefix}${path}`);
  return zipSync({
    [key("activities.csv")]: strToU8(csv),
    [key("activities/100.gpx")]: strToU8(gpx),
    [key("activities/bad.gpx")]: strToU8("not a gpx file"),
  });
}

describe("parseArchive", () => {
  it("imports a root zip and ignores one corrupt GPS file", () => {
    const phases: string[] = [];
    const result = parseArchive(archive(""), (progress) => {
      phases.push(progress.phase);
    });
    expect(result.warnings).toBe(1);
    expect(result.summary.totals.activityCount).toBe(2);
    expect(result.summary.totals.distanceMeters).toBe(1200);
    expect(result.summary.geography?.tracks[0]?.points.length).toBeGreaterThan(1);
    expect(phases).toContain("unzipping");
    expect(phases).toContain("parsing_csv");
    expect(phases).toContain("parsing_gps");
    expect(phases).toContain("computing_stats");
  });

  it("imports the same archive when it sits in a single folder", () => {
    const result = parseArchive(archive("StravaExport/"));
    expect(result.warnings).toBe(1);
    expect(result.summary.totals.activityCount).toBe(2);
    expect(result.summary.geography).toBeDefined();
  });

  it("rejects a zip with no activities.csv", () => {
    const bytes = zipSync({ "readme.txt": strToU8("hi") });
    expect(() => parseArchive(bytes)).toThrow(/activities\.csv/);
  });

  it("reads gear and community tables from a foldered zip and still skips media", () => {
    const activities = [
      '"Activity ID","Activity Date","Activity Name","Activity Type","Activity Description","Activity Gear","Distance"',
      '"100","Oct 12, 2023, 6:45:12 AM","Loop","Run","With [strava://athletes/42/4]Alex","Daily trainers","5"',
      '"200","Nov 2, 2023, 7:00:00 AM","Spin","Ride","With [strava://athletes/42/4]Alex and [strava://athletes/7/3]Sam","Road bike","20"',
    ].join("\n");
    const mediaReactions = ["Reaction Type", ...Array.from({ length: 9 }, () => "Kudos")].join(
      "\n",
    );
    const bytes = zipSync({
      "Export/activities.csv": strToU8(activities),
      "Export/shoes.csv": strToU8("Shoe Name,Shoe Brand,Shoe Model\nDaily trainers,Acme,Flow\n"),
      "Export/bikes.csv": strToU8("Bike Name\nRoad bike\n"),
      "Export/reactions.csv": strToU8("Reaction Type\nKudos\nLike\nKudos\n"),
      "Export/comments.csv": strToU8("Comment\nNice\n\nAgain\n"),
      "Export/media/video.mp4": strToU8("this payload must not be inflated into memory"),
      "Export/media/reactions.csv": strToU8(mediaReactions),
      "Export/media/shoes.csv": strToU8("Shoe Name\nShould not count\n"),
    });
    const result = parseArchive(bytes);
    expect(result.warnings).toBe(0);
    expect(result.summary.totals.activityCount).toBe(2);
    expect(result.summary.gear?.ranking.map((item) => [item.name, item.kind, item.distanceMeters])).toEqual(
      [
        ["Road bike", "bike", 20000],
        ["Daily trainers", "shoe", 5000],
      ],
    );
    expect(result.summary.social?.crew.map((mate) => [mate.name, mate.activityCount])).toEqual([
      ["Alex", 2],
      ["Sam", 1],
    ]);
    expect(result.summary.social?.kudosGiven).toBe(2);
    expect(result.summary.social?.likesGiven).toBe(1);
    expect(result.summary.social?.commentsWritten).toBe(2);
  });

  it("skips media files while unzipping", () => {
    const bytes = zipSync({
      "activities.csv": strToU8(csv),
      "activities/100.gpx": strToU8(gpx),
      "activities/bad.gpx": strToU8("not a gpx file"),
      "media/video.mp4": strToU8("this payload must not be inflated into memory"),
    });
    const result = parseArchive(bytes);
    expect(result.warnings).toBe(1);
    expect(result.summary.totals.activityCount).toBe(2);
  });
});
