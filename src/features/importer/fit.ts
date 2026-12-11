import type { GpsPoint } from "@/lib/schemas/activity";

const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00,
  0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400,
];

const BASE_SIZE = [1, 1, 1, 2, 2, 4, 4, 1, 4, 8, 1, 2, 4, 1];

const FIT_EPOCH_OFFSET_SECONDS = 631065600;
const SEMICIRCLE_TO_DEGREES = 180 / 2147483648;

type FieldDef = { num: number; size: number; base: number };
type MessageDef = {
  little: boolean;
  global: number;
  fields: FieldDef[];
  devSizes: number[];
};

export function fitCrc16(bytes: Uint8Array, start: number, end: number): number {
  let crc = 0;
  for (let index = start; index < end; index += 1) {
    const byte = bytes[index];
    if (byte === undefined) {
      break;
    }
    const low = CRC_TABLE[crc & 0x0f] ?? 0;
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ low ^ (CRC_TABLE[byte & 0x0f] ?? 0);
    const high = CRC_TABLE[crc & 0x0f] ?? 0;
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ high ^ (CRC_TABLE[(byte >> 4) & 0x0f] ?? 0);
  }
  return crc;
}

function readScalar(
  view: DataView,
  offset: number,
  typeId: number,
  little: boolean,
): number | undefined {
  if (typeId === 0 || typeId === 2 || typeId === 10 || typeId === 13) {
    const value = view.getUint8(offset);
    return value === 0xff ? undefined : value;
  }
  if (typeId === 1) {
    const value = view.getInt8(offset);
    return value === 0x7f ? undefined : value;
  }
  if (typeId === 3) {
    const value = view.getInt16(offset, little);
    return value === 0x7fff ? undefined : value;
  }
  if (typeId === 4 || typeId === 11) {
    const value = view.getUint16(offset, little);
    return value === 0xffff ? undefined : value;
  }
  if (typeId === 5) {
    const value = view.getInt32(offset, little);
    return value === 0x7fffffff ? undefined : value;
  }
  if (typeId === 6 || typeId === 12) {
    const value = view.getUint32(offset, little);
    return value === 0xffffffff ? undefined : value;
  }
  if (typeId === 8) {
    const value = view.getFloat32(offset, little);
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeId === 9) {
    const value = view.getFloat64(offset, little);
    return Number.isFinite(value) ? value : undefined;
  }
  return undefined;
}

function timestampIso(fitSeconds: number): string {
  const iso = new Date((fitSeconds + FIT_EPOCH_OFFSET_SECONDS) * 1000).toISOString();
  return iso.endsWith(".000Z") ? `${iso.slice(0, -5)}Z` : iso;
}

export function parseFitTrack(bytes: Uint8Array): GpsPoint[] {
  if (bytes.length < 12) {
    throw new Error("Unreadable FIT file");
  }
  const headerSize = bytes[0];
  if (headerSize === undefined || headerSize < 12 || bytes.length < headerSize) {
    throw new Error("Unreadable FIT file");
  }
  if (
    bytes[8] !== 0x2e ||
    bytes[9] !== 0x46 ||
    bytes[10] !== 0x49 ||
    bytes[11] !== 0x54
  ) {
    throw new Error("Unreadable FIT file");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const dataSize = view.getUint32(4, true);
  const dataEnd = headerSize + dataSize;
  if (dataEnd > bytes.length) {
    throw new Error("Unreadable FIT file");
  }
  if (headerSize >= 14) {
    const headerCrc = view.getUint16(12, true);
    if (headerCrc !== 0 && fitCrc16(bytes, 0, 12) !== headerCrc) {
      throw new Error("Unreadable FIT file");
    }
  }
  if (bytes.length >= dataEnd + 2 && fitCrc16(bytes, 0, dataEnd) !== view.getUint16(dataEnd, true)) {
    throw new Error("Unreadable FIT file");
  }

  const definitions = new Map<number, MessageDef>();
  const points: GpsPoint[] = [];
  let offset = headerSize;
  let lastTimestamp: number | undefined;

  while (offset < dataEnd) {
    const header = bytes[offset];
    if (header === undefined) {
      throw new Error("Unreadable FIT file");
    }
    offset += 1;
    const compressed = (header & 0x80) !== 0;
    const local = compressed ? (header >> 5) & 0x03 : header & 0x0f;

    if (!compressed && (header & 0x40) !== 0) {
      const arch = bytes[offset + 1];
      const fieldCount = bytes[offset + 4];
      if (arch === undefined || (arch !== 0 && arch !== 1) || fieldCount === undefined) {
        throw new Error("Unreadable FIT file");
      }
      const little = arch === 0;
      const global = view.getUint16(offset + 2, little);
      let cursor = offset + 5;
      const fields: FieldDef[] = [];
      for (let index = 0; index < fieldCount; index += 1) {
        const num = bytes[cursor];
        const size = bytes[cursor + 1];
        const base = bytes[cursor + 2];
        if (num === undefined || size === undefined || base === undefined) {
          throw new Error("Unreadable FIT file");
        }
        fields.push({ num, size, base });
        cursor += 3;
      }
      const devSizes: number[] = [];
      if ((header & 0x20) !== 0) {
        const devCount = bytes[cursor];
        if (devCount === undefined) {
          throw new Error("Unreadable FIT file");
        }
        cursor += 1;
        for (let index = 0; index < devCount; index += 1) {
          const size = bytes[cursor + 1];
          if (size === undefined || bytes[cursor] === undefined || bytes[cursor + 2] === undefined) {
            throw new Error("Unreadable FIT file");
          }
          devSizes.push(size);
          cursor += 3;
        }
      }
      definitions.set(local, { little, global, fields, devSizes });
      offset = cursor;
      continue;
    }

    const definition = definitions.get(local);
    if (definition === undefined) {
      throw new Error("Unreadable FIT file");
    }

    let recordTimestamp = lastTimestamp;
    if (compressed && lastTimestamp !== undefined) {
      const timeOffset = header & 0x1f;
      const base = Math.floor(lastTimestamp / 32) * 32;
      const next = base + timeOffset < lastTimestamp ? base + timeOffset + 32 : base + timeOffset;
      recordTimestamp = next;
      lastTimestamp = next;
    }

    let lat: number | undefined;
    let lon: number | undefined;
    let elevation: number | undefined;
    let cursor = offset;
    for (const field of definition.fields) {
      const typeId = field.base & 0x1f;
      const typeSize = BASE_SIZE[typeId] ?? 0;
      let scalar: number | undefined;
      if (typeId !== 7 && typeSize > 0 && field.size >= typeSize && field.size % typeSize === 0) {
        if (cursor + typeSize > dataEnd) {
          throw new Error("Unreadable FIT file");
        }
        scalar = readScalar(view, cursor, typeId, definition.little);
      }
      cursor += field.size;
      if (cursor > dataEnd) {
        throw new Error("Unreadable FIT file");
      }
      if (scalar === undefined) {
        continue;
      }
      if (field.num === 253) {
        recordTimestamp = scalar;
        lastTimestamp = scalar;
      }
      if (definition.global !== 20) {
        continue;
      }
      if (field.num === 0) {
        lat = scalar * SEMICIRCLE_TO_DEGREES;
      } else if (field.num === 1) {
        lon = scalar * SEMICIRCLE_TO_DEGREES;
      } else if (field.num === 78) {
        elevation = scalar / 5 - 500;
      } else if (field.num === 2 && elevation === undefined) {
        elevation = scalar / 5 - 500;
      }
    }
    for (const size of definition.devSizes) {
      cursor += size;
    }
    if (cursor > dataEnd) {
      throw new Error("Unreadable FIT file");
    }
    offset = cursor;

    if (
      definition.global === 20 &&
      lat !== undefined &&
      lon !== undefined &&
      Math.abs(lat) <= 90 &&
      Math.abs(lon) <= 180
    ) {
      const point: GpsPoint = { lat, lon };
      if (elevation !== undefined && Number.isFinite(elevation)) {
        point.elevationMeters = elevation;
      }
      if (recordTimestamp !== undefined) {
        point.timestamp = timestampIso(recordTimestamp);
      }
      points.push(point);
    }
  }

  return points;
}
