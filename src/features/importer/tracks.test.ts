import { gzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { fitCrc16, parseFitTrack } from "./fit";
import { parseGpx, parseTcx, readGpsTrack } from "./tracks";

const FIT_EPOCH_OFFSET_SECONDS = 631065600;

function pushU16(bytes: number[], value: number) {
  bytes.push(value & 0xff, (value >> 8) & 0xff);
}

function pushU32(bytes: number[], value: number) {
  const unsigned = value < 0 ? value + 4294967296 : value;
  bytes.push(
    unsigned & 0xff,
    Math.floor(unsigned / 256) & 0xff,
    Math.floor(unsigned / 65536) & 0xff,
    Math.floor(unsigned / 16777216) & 0xff,
  );
}

function semicircles(degrees: number): number {
  return Math.round((degrees * 2147483648) / 180);
}

function buildFit(): Uint8Array {
  const records: number[] = [];
  records.push(0x60, 0, 0, 20, 0, 4);
  records.push(0, 4, 0x85, 1, 4, 0x85, 2, 2, 0x84, 253, 4, 0x86);
  records.push(1, 0, 1, 0);
  const samples = [
    { lat: 48.8566, lon: 2.3522, elevation: 35, unix: 1_700_000_000 },
    { lat: 48.8576, lon: 2.3522, elevation: 36, unix: 1_700_000_010 },
    { lat: 48.8576, lon: 2.354, elevation: 40, unix: 1_700_000_020 },
  ];
  for (const sample of samples) {
    records.push(0);
    pushU32(records, semicircles(sample.lat));
    pushU32(records, semicircles(sample.lon));
    pushU16(records, Math.round((sample.elevation + 500) * 5));
    pushU32(records, sample.unix - FIT_EPOCH_OFFSET_SECONDS);
    records.push(7);
  }

  const header = [14, 0x20, 0x2b, 0x08];
  pushU32(header, records.length);
  header.push(0x2e, 0x46, 0x49, 0x54);
  pushU16(header, fitCrc16(Uint8Array.from(header), 0, 12));
  const body = Uint8Array.from([...header, ...records]);
  const fileCrc = fitCrc16(body, 0, body.length);
  const full = new Uint8Array(body.length + 2);
  full.set(body);
  full[body.length] = fileCrc & 0xff;
  full[body.length + 1] = (fileCrc >> 8) & 0xff;
  return full;
}

const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <trk><trkseg>
    <trkpt lat="48.8566" lon="2.3522"><ele>35</ele><time>2023-11-14T22:13:20Z</time></trkpt>
    <trkpt lat="48.8576" lon="2.3522"><ele>36</ele><time>2023-11-14T22:13:30Z</time></trkpt>
    <trkpt lat="48.8576" lon="2.3540"><ele>40</ele><time>2023-11-14T22:13:40Z</time></trkpt>
  </trkseg></trk>
</gpx>`;

const tcx = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase>
  <Activities><Activity><Lap><Track>
    <Trackpoint>
      <Time>2023-11-14T22:13:20Z</Time>
      <Position>
        <LatitudeDegrees>48.8566</LatitudeDegrees>
        <LongitudeDegrees>2.3522</LongitudeDegrees>
      </Position>
      <AltitudeMeters>35</AltitudeMeters>
    </Trackpoint>
    <Trackpoint>
      <Time>2023-11-14T22:13:30Z</Time>
      <Position>
        <LatitudeDegrees>48.8576</LatitudeDegrees>
        <LongitudeDegrees>2.3522</LongitudeDegrees>
      </Position>
      <AltitudeMeters>36</AltitudeMeters>
    </Trackpoint>
  </Track></Lap></Activity></Activities>
</TrainingCenterDatabase>`;

describe("GPS tracks", () => {
  it("reads GPX without DOMParser", () => {
    const points = parseGpx(gpx);
    expect(points).toHaveLength(3);
    expect(points[0]?.lat).toBeCloseTo(48.8566);
    expect(points[0]?.lon).toBeCloseTo(2.3522);
    expect(points[0]?.elevationMeters).toBe(35);
    expect(points[0]?.timestamp).toBe("2023-11-14T22:13:20Z");
  });

  it("reads GPX trackpoints with single-quoted attributes", () => {
    const points = parseGpx(
      `<gpx><trk><trkseg><trkpt lat='48.8566' lon='2.3522'></trkpt></trkseg></trk></gpx>`,
    );
    expect(points).toHaveLength(1);
    expect(points[0]?.lat).toBeCloseTo(48.8566);
    expect(points[0]?.lon).toBeCloseTo(2.3522);
  });

  it("treats a FIT header CRC of 0x0000 as not calculated", () => {
    const fit = buildFit();
    fit[12] = 0;
    fit[13] = 0;
    const dataEnd = 14 + new DataView(fit.buffer, fit.byteOffset, fit.byteLength).getUint32(4, true);
    const fileCrc = fitCrc16(fit, 0, dataEnd);
    fit[dataEnd] = fileCrc & 0xff;
    fit[dataEnd + 1] = (fileCrc >> 8) & 0xff;
    expect(parseFitTrack(fit)).toHaveLength(3);
  });

  it("reads TCX trackpoints", () => {
    const points = parseTcx(tcx);
    expect(points).toHaveLength(2);
    expect(points[1]?.lat).toBeCloseTo(48.8576);
    expect(points[1]?.elevationMeters).toBe(36);
  });

  it("reads a FIT record and the same file gzipped", () => {
    const fit = buildFit();
    const points = parseFitTrack(fit);
    expect(points).toHaveLength(3);
    expect(points[0]?.lat).toBeCloseTo(48.8566, 4);
    expect(points[0]?.lon).toBeCloseTo(2.3522, 4);
    expect(points[0]?.elevationMeters).toBeCloseTo(35, 5);
    expect(points[2]?.timestamp).toBe("2023-11-14T22:13:40Z");
    expect(points[1]?.lat).not.toBeCloseTo(points[0]?.lat ?? 0, 4);

    const gzipped = readGpsTrack(gzipSync(fit), "activities/100.fit.gz");
    expect(gzipped).toHaveLength(3);
    expect(gzipped[0]?.lat).toBeCloseTo(48.8566, 4);
  });

  it("rejects a corrupt GPX payload", () => {
    expect(() => parseGpx("this is not a track")).toThrow(/GPX/);
    expect(() => readGpsTrack(Uint8Array.from([1, 2, 3]), "activities/bad.fit")).toThrow(
      /FIT/,
    );
  });
});
