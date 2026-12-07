---
name: falsehoods-time
description: Real-world rules for dates, times, time zones, durations, scheduling, and calendars (UTC storage, DST, date-only values, parsing, clocks). Use whenever code stores, compares, parses, formats, schedules, or calculates with dates or times, including expirations, birthdays, deadlines, reports, and cron jobs.
---
# Dates, times, and time zones

Distilled from falsehoods-about-time literature. Source list: https://github.com/kdeldycke/awesome-falsehood (time section).

## TIME-001 [critical] Store instants in UTC with a real type
**Rule:** Store moments in time as UTC instants using native types (timestamptz, Instant, DateTimeOffset, ISO 8601 with Z). Never store local time strings or fixed offsets as if they were zones.
**Verify:** Schema uses timestamp-with-time-zone types; API returns RFC 3339 timestamps.

## TIME-002 [high] Keep the IANA zone for local scheduling
**Rule:** For events defined in local time (meetings, reminders, store hours), store the local date-time plus the IANA zone id (for example America/Bogota), not just the UTC instant, because zone rules change.
**Verify:** A future-event model has both local time and zone id.

## TIME-003 [high] A day is not 24 hours
**Rule:** Use date libraries for arithmetic (java.time, DateTimeOffset/NodaTime, Temporal or Luxon). Days can have 23 or 25 hours at DST changes, and months have different lengths.
**Verify:** Tests cross DST transitions (for example America/New_York in March and November) and month ends.

## TIME-004 [medium] Date-only is not an instant
**Rule:** Birthdays, due dates, and invoice dates use date-only types (LocalDate, DateOnly, ISO `YYYY-MM-DD`). Do not model them as midnight UTC, which shifts the day in negative offsets such as Colombia (UTC-5).
**Verify:** A birthday saved as 2000-03-15 displays as 15 March for users in UTC-5 and UTC+13.

## TIME-005 [medium] Parse only well-defined formats
**Rule:** Parse ISO 8601 or RFC 3339 at boundaries; never guess locale formats such as 03/04/2026. Be aware that JavaScript parses date-only strings as UTC and date-time strings without offset as local time.
**Verify:** Parsers reject ambiguous formats; tests include "03/04/2026" being rejected.

## TIME-006 [medium] Do not hard-code offsets or trust the server zone
**Rule:** Keep tzdata updated, and set the process time zone explicitly (UTC in containers). Never assume the server zone equals the user's zone.
**Verify:** Container sets `TZ=UTC` or equivalent; tests run under several zones.

## TIME-007 [medium] Clocks lie
**Rule:** Use a monotonic clock for durations and timeouts; inject a `Clock` or time provider for testability; expect clock skew between machines.
**Verify:** Business code receives a clock dependency; tests use a fixed clock.

## TIME-008 [low] Calendars have edge cases
**Rule:** Handle 29 February, leap seconds (do not rely on second 60), ISO week numbering versus locale weeks, and "end of month" semantics explicitly.
**Verify:** Tests include 2028-02-29 and last-day-of-month recurrences.

## TIME-009 [medium] Test across hostile zones
**Rule:** Run time-sensitive tests in zones such as America/Bogota (UTC-5), Asia/Kolkata (UTC+5:30), Pacific/Chatham (UTC+12:45), and Pacific/Auckland.
**Verify:** CI matrix or test parameters cover these zones.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
