---
name: falsehoods-numbers-i18n
description: Real-world rules for localized numbers, decimal separators, grouping, digits, plural rules, currency and unit formatting, invisible characters, percentages, temperatures, and measurements. Use whenever parsing or formatting numbers, prices, counts, dates alongside numbers, or user-facing text that depends on locale.
---
# Numbers and localization

Distilled from the falsehoods literature on internationalization, prices, and language. Sources: https://github.com/kdeldycke/awesome-falsehood (Internationalization; Business), https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html, and https://www.unicode.org/reports/tr35/.

## I18N-001 [high] Decimal separators and grouping are locale data
**Rule:** Parse and format numbers with locale-aware APIs (Intl, ICU, CLDR). Do not hard-code `.` as the decimal separator or `,` as the thousands separator.
**Verify:** Tests format `1234.5` for `en-US`, `de-DE`, `es-CO`, and `fr-FR`; parsing round-trips.

## I18N-002 [medium] Digits are not always 0–9
**Rule:** Do not assume ASCII digits in user input or output. Accept locale digits where the API supports them and normalize only at a defined boundary.
**Verify:** Tests parse Arabic-Indic and Devanagari digits and display localized digits.

## I18N-003 [high] Plural rules are not singular/plural
**Rule:** Use CLDR plural categories (zero, one, two, few, many, other) and the locale's rules. Do not build sentences with `count == 1 ? ... : ...`.
**Verify:** Tests cover Arabic, Russian, Polish, and Welsh counts with the expected categories.

## I18N-004 [medium] Currency and unit formatting is not concatenation
**Rule:** Use locale currency and unit formatting for symbol placement, spacing, and negatives. Do not concatenate a symbol with a raw number.
**Verify:** Tests format the same amount in `en-US`, `de-DE`, `ja-JP`, and a negative value.

## I18N-005 [medium] Localized output contains invisible characters
**Rule:** Expect non-breaking spaces, bidi marks, and narrow no-break spaces. Do not trim or compare formatted strings as if they were ASCII.
**Verify:** Tests compare semantic values, not formatted strings; snapshots account for invisible characters.

## I18N-006 [medium] Percentages, temperatures, and measurements localize differently
**Rule:** Localize units and differences correctly (for example, a temperature difference versus an absolute value). Do not translate a unit label independently of its value semantics.
**Verify:** Tests convert and format `°C`/`°F` values and differences; unit labels follow the locale.
