const countFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("en", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatCount(value: number): string {
  return countFormat.format(Math.round(value));
}

export function formatOptionalCount(value: number | undefined): string {
  if (value === undefined) {
    return "—";
  }
  return formatCount(value);
}

export function formatDistanceKm(meters: number): string {
  return `${oneDecimal.format(meters / 1000)} km`;
}

export function formatOptionalDistanceKm(meters: number | undefined): string {
  if (meters === undefined) {
    return "—";
  }
  return formatDistanceKm(meters);
}

export function formatMovingTime(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${formatCount(minutes)} min`;
  }
  if (minutes === 0) {
    return `${formatCount(hours)} h`;
  }
  return `${formatCount(hours)} h ${formatCount(minutes)} min`;
}

export function formatOptionalMovingTime(seconds: number | undefined): string {
  if (seconds === undefined) {
    return "—";
  }
  return formatMovingTime(seconds);
}

export function formatElevationM(meters: number): string {
  return `${formatCount(meters)} m`;
}

export function formatOptionalElevationM(meters: number | undefined): string {
  if (meters === undefined) {
    return "—";
  }
  return formatElevationM(meters);
}

export function monthName(month: number): string {
  const name = MONTH_NAMES[month - 1];
  if (name === undefined) {
    return "";
  }
  return name;
}

export function formatMonthYear(year: number, month: number): string {
  const name = monthName(month);
  if (name === "") {
    return String(year);
  }
  return `${name} ${year}`;
}

export function formatDateKey(dateKey: string): string {
  const parts = dateKey.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (
    parts.length !== 3 ||
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return dateKey;
  }
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatCoveredPeriod(
  firstDateKey: string | undefined,
  lastDateKey: string | undefined,
): string {
  if (firstDateKey === undefined || lastDateKey === undefined) {
    return "—";
  }
  if (firstDateKey === lastDateKey) {
    return formatDateKey(firstDateKey);
  }
  return `${formatDateKey(firstDateKey)} – ${formatDateKey(lastDateKey)}`;
}

export function formatWeekOf(weekStartDate: string): string {
  return `Week of ${formatDateKey(weekStartDate)}`;
}

export function weekdayShort(label: string): string {
  return label.slice(0, 3);
}

export function formatSportLabel(sportType: string): string {
  if (sportType.length === 0) {
    return sportType;
  }
  return `${sportType.charAt(0).toUpperCase()}${sportType.slice(1)}`;
}
