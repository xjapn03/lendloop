const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

const DEFAULT_TIME_ZONE = "America/Bogota";

/**
 * The app stores date-only values. User-facing "today" must follow the
 * neighborhood's timezone, not UTC, or a request made in the evening in
 * Bogotá looks like it starts in the past.
 */
export function appTimeZone(): string {
  return (
    process.env.NEXT_PUBLIC_APP_TIMEZONE?.trim() ||
    process.env.APP_TIMEZONE?.trim() ||
    DEFAULT_TIME_ZONE
  );
}

export function todayInAppZone(now: Date = new Date(), timeZone: string = appTimeZone()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

export function compareDateOnly(left: string, right: string): number {
  return left.localeCompare(right);
}

export function overlaps(
  leftStart: string,
  leftEnd: string,
  rightStart: string,
  rightEnd: string,
): boolean {
  return leftStart <= rightEnd && rightStart <= leftEnd;
}

export function daysBetween(start: string, end: string): number {
  const startMs = Date.parse(`${start}T00:00:00.000Z`);
  const endMs = Date.parse(`${end}T00:00:00.000Z`);
  return Math.round((endMs - startMs) / 86_400_000);
}

export function validateDateRange(
  startDate: string,
  endDate: string,
  today: string = todayInAppZone(),
): string | null {
  if (!isValidDateOnly(startDate) || !isValidDateOnly(endDate)) {
    return "Dates must use the YYYY-MM-DD format.";
  }
  if (compareDateOnly(startDate, endDate) > 0) {
    return "The start date must be before or equal to the end date.";
  }
  if (compareDateOnly(startDate, today) < 0) {
    return "The start date cannot be in the past.";
  }
  const length = daysBetween(startDate, endDate);
  if (length > 60) {
    return "A loan can span at most 60 days.";
  }
  return null;
}

export function isOverdue(endDate: string, today: string = todayInAppZone()): boolean {
  return compareDateOnly(endDate, today) < 0;
}
