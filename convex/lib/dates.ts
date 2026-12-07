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
  today: string = todayUtc(),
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

export function isOverdue(endDate: string, today: string = todayUtc()): boolean {
  return compareDateOnly(endDate, today) < 0;
}
