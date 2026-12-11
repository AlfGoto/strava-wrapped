const FR_MONTHS: Record<string, number> = {
  janv: 1,
  fevr: 2,
  mars: 3,
  avr: 4,
  mai: 5,
  juin: 6,
  juil: 7,
  aout: 8,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const EN_MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function utcStamp(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): string | undefined {
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return undefined;
  }
  const iso = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    return undefined;
  }
  return iso;
}

function monthKey(token: string): string {
  return token
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\./g, "");
}

export function parseStravaDate(value: string): string | undefined {
  const cleaned = value.trim().replace(/\u00a0/g, " ").replace(/\s+/g, " ");
  if (cleaned === "") {
    return undefined;
  }

  const isoOffset =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(
      cleaned,
    );
  if (isoOffset !== null) {
    const year = Number(isoOffset[1]);
    const month = Number(isoOffset[2]);
    const day = Number(isoOffset[3]);
    const hour = Number(isoOffset[4]);
    const minute = Number(isoOffset[5]);
    const second = Number(isoOffset[6]);
    if (utcStamp(year, month, day, hour, minute, second) === undefined) {
      return undefined;
    }
    return cleaned;
  }

  const isoLocal = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(cleaned);
  if (isoLocal !== null) {
    return utcStamp(
      Number(isoLocal[1]),
      Number(isoLocal[2]),
      Number(isoLocal[3]),
      Number(isoLocal[4]),
      Number(isoLocal[5]),
      Number(isoLocal[6]),
    );
  }

  const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
  if (isoDate !== null) {
    const stamped = utcStamp(
      Number(isoDate[1]),
      Number(isoDate[2]),
      Number(isoDate[3]),
      0,
      0,
      0,
    );
    return stamped === undefined ? undefined : cleaned;
  }

  const french =
    /^(\d{1,2})\s+([A-Za-zÀ-ÿ.]+)\s+(\d{4}),\s+(\d{1,2}):(\d{2}):(\d{2})$/.exec(
      cleaned,
    );
  if (french !== null) {
    const monthToken = french[2];
    if (monthToken === undefined) {
      return undefined;
    }
    const month = FR_MONTHS[monthKey(monthToken)];
    if (month === undefined) {
      return undefined;
    }
    return utcStamp(
      Number(french[3]),
      month,
      Number(french[1]),
      Number(french[4]),
      Number(french[5]),
      Number(french[6]),
    );
  }

  const english =
    /^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4}),\s+(\d{1,2}):(\d{2}):(\d{2})\s+([AP]M)$/i.exec(
      cleaned,
    );
  if (english === null) {
    return undefined;
  }
  const monthToken = english[1];
  const ampm = english[7];
  if (monthToken === undefined || ampm === undefined) {
    return undefined;
  }
  const month = EN_MONTHS[monthKey(monthToken)];
  if (month === undefined) {
    return undefined;
  }
  let hour = Number(english[4]);
  if (hour < 1 || hour > 12) {
    return undefined;
  }
  if (ampm.toUpperCase() === "AM") {
    hour = hour === 12 ? 0 : hour;
  } else {
    hour = hour === 12 ? 12 : hour + 12;
  }
  return utcStamp(
    Number(english[3]),
    month,
    Number(english[2]),
    hour,
    Number(english[5]),
    Number(english[6]),
  );
}
