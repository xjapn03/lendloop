---
name: falsehoods-names
description: Real-world rules for person names in forms, databases, search, and documents (single names, two surnames, non-Latin scripts, changes over time). Use whenever designing or validating name fields, user profiles, registration, billing, KYC, or any entity that stores a person's name, even if the request just says "add a name field".
---
# Person names

Distilled from the falsehoods-about-names literature. Source list: https://github.com/kdeldycke/awesome-falsehood (section on names).

## NAME-001 [high] Do not require first plus last
**Rule:** Do not force a first-name/last-name split. Store `full_name` as entered, plus optional `given_name`, `family_name`, and `display_name`.
**Why:** Some people have one name; others have several given names or compound family names.
**Verify:** Tests accept "Madonna", "María de los Ángeles García-Márquez", and a name with a single token.

## NAME-002 [high] Support two surnames
**Rule:** Support Hispanic naming (paternal and maternal surnames) without truncating or reordering. Do not treat the second surname as a middle name.
**Verify:** A test stores and displays "Juan Carlos Pérez Gómez" unchanged.

## NAME-003 [high] Allow all Unicode letters
**Rule:** Accept letters from any script, combining marks, spaces, apostrophes, hyphens, and periods. Do not restrict to ASCII or to `[A-Za-z]`.
**Verify:** Tests accept "Zoë", "O'Brien", "Núñez", "李小龍", "Ольга", and a name with a combining accent.

## NAME-004 [medium] Generous but bounded length
**Rule:** Do not set short maximums such as 30 characters. Allow at least 200 characters in storage and show long names with wrapping or truncation in the UI only.
**Verify:** A 150-character name round-trips through API, database, and UI.

## NAME-005 [medium] Do not alter capitalization
**Rule:** Trim and collapse whitespace, normalize to NFC, but never auto Title-Case or lowercase names ("McDonald", "van der Berg", "de la Cruz").
**Verify:** Stored value equals input except for whitespace and normalization.

## NAME-006 [medium] Names are not identifiers
**Rule:** Never use a name as a key or uniqueness constraint. Names collide, change, and have variants.
**Verify:** Schema has an internal id; no unique index on name fields.

## NAME-007 [medium] Names change
**Rule:** Allow edits and keep history when legal or audit requirements demand it. Separate legal name from preferred or display name.
**Verify:** A user can update the name and the audit trail records the change when required.

## NAME-008 [medium] Do not infer gender, title, or ethnicity
**Rule:** Do not derive salutation, gender, or origin from a name. Make those fields optional and user-provided.
**Verify:** No code path guesses attributes from name strings.

## NAME-009 [medium] Search and sorting are locale-aware
**Rule:** Match names case-insensitively and accent-insensitively using proper collation or normalization; do not assume the family name is the last token when sorting.
**Verify:** A search for "garcia" finds "García"; sorting uses the configured collation.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
