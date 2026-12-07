---
name: falsehoods-text-unicode
description: Real-world rules for text handling, Unicode, normalization, collation, encodings, internationalization, bidirectional text, and CSV safety. Use whenever code measures, compares, sorts, searches, truncates, stores, imports, or displays user text, builds localized messages, or processes files.
---
# Text and Unicode

Distilled from falsehoods-about-text, Unicode, and i18n literature. Source list: https://github.com/kdeldycke/awesome-falsehood.

## TEXT-001 [high] Length depends on what you count
**Rule:** UTF-16 code units, code points, bytes, and grapheme clusters differ. Count graphemes for user-facing limits; count bytes for storage limits; never slice strings by index in the middle of a character.
**Verify:** Tests use "👨‍👩‍👧‍👦", "é" in decomposed form, and a surrogate-pair emoji.

## TEXT-002 [high] Normalize and fold before comparing
**Rule:** Normalize to NFC (or NFKC for identifiers) and use proper case folding for comparisons; do not rely on `toLowerCase` for all languages (Turkish dotless i, German ß).
**Verify:** Tests compare composed and decomposed "é", and Turkish "İ".

## TEXT-003 [high] UTF-8 end to end
**Rule:** Use UTF-8 in files, HTTP, and databases (utf8mb4 on MySQL), declare encodings explicitly, and measure length limits in characters, not bytes.
**Verify:** Database and connection encodings are set; an emoji round-trips through the full stack.

## TEXT-004 [medium] Sorting and searching are locale-specific
**Rule:** Use ICU or database collations for the target locale (Spanish treats "ñ" as a distinct letter) and offer accent-insensitive search where appropriate.
**Verify:** Sorting test for "n", "ñ", "o" in es-CO order; search finds "Jose" and "José".

## TEXT-005 [medium] Text direction and layout vary
**Rule:** Support right-to-left scripts with `dir="auto"` or logical CSS properties, and avoid concatenating UI strings.
**Verify:** UI renders an Arabic or Hebrew sample correctly in a visual or e2e test.

## TEXT-006 [high] Beware confusables and control characters
**Rule:** Restrict or normalize usernames and domains against homoglyph attacks, strip or escape control and bidirectional override characters in logs and code review tooling, and reject invisible characters in identifiers.
**Verify:** Tests reject a username mixing Latin and Cyrillic look-alikes; log output neutralizes newlines.

## TEXT-007 [medium] Do not assume file encoding or line endings
**Rule:** Specify encodings (StandardCharsets.UTF_8, Encoding.UTF8, 'utf8'), handle BOM and CRLF on import, and test files created on other platforms.
**Verify:** Import tests include a BOM-prefixed CRLF file.

## TEXT-008 [medium] Messages need real i18n
**Rule:** Use ICU MessageFormat or equivalent for plurals, gender, and ordering; never build sentences from fragments.
**Verify:** Message catalogs hold full sentences with placeholders; plural tests cover 0, 1, and many.

## TEXT-009 [medium] CSV and spreadsheets are an injection vector
**Rule:** Prefix cells that begin with "=", "+", "-", or "@" when exporting user data, and document delimiter and encoding (Excel in es-CO often expects ";" and UTF-8 with BOM).
**Verify:** Export test contains a formula-like value that is neutralized.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
