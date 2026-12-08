import { describe, expect, it } from "vitest";
import {
  daysBetween,
  isValidDateOnly,
  overlaps,
  todayInAppZone,
  todayUtc,
  validateDateRange,
} from "../convex/lib/dates";

describe("date-only helpers", () => {
  it("accepts real calendar dates only", () => {
    expect(isValidDateOnly("2026-12-07")).toBe(true);
    expect(isValidDateOnly("2026-02-30")).toBe(false);
    expect(isValidDateOnly("07/12/2026")).toBe(false);
    expect(isValidDateOnly("2026-2-7")).toBe(false);
  });

  it("uses UTC for today", () => {
    expect(todayUtc(new Date("2026-12-07T23:59:59.000Z"))).toBe("2026-12-07");
    expect(todayUtc(new Date("2026-12-08T00:00:01.000Z"))).toBe("2026-12-08");
  });

  it("uses the app timezone for the neighborhood's today", () => {
    // 2026-12-08T03:30:00Z is 2026-12-07 22:30 in Bogotá (UTC-5).
    expect(todayInAppZone(new Date("2026-12-08T03:30:00.000Z"), "America/Bogota")).toBe(
      "2026-12-07",
    );
    expect(todayInAppZone(new Date("2026-12-08T05:30:00.000Z"), "America/Bogota")).toBe(
      "2026-12-08",
    );
  });

  it("detects inclusive overlaps", () => {
    expect(overlaps("2026-12-01", "2026-12-03", "2026-12-03", "2026-12-05")).toBe(true);
    expect(overlaps("2026-12-01", "2026-12-03", "2026-12-04", "2026-12-05")).toBe(false);
  });

  it("counts calendar days across month boundaries", () => {
    expect(daysBetween("2026-02-27", "2026-03-02")).toBe(3);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  });

  it("rejects past starts and ranges longer than 60 days", () => {
    expect(validateDateRange("2026-12-06", "2026-12-08", "2026-12-07")).toMatch(/past/);
    expect(validateDateRange("2026-12-07", "2026-12-06", "2026-12-07")).toMatch(/before/);
    expect(validateDateRange("2026-12-07", "2027-02-07", "2026-12-07")).toMatch(/60 days/);
    expect(validateDateRange("2026-12-07", "2026-12-09", "2026-12-07")).toBeNull();
  });
});
