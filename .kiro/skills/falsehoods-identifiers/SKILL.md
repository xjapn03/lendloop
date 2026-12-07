---
name: falsehoods-identifiers
description: Real-world rules for identifiers, primary keys, UUIDs/ULIDs, usernames, slugs, natural keys, and namespaced external codes. Use whenever designing public IDs, URLs, APIs, import/export, deduplication, uniqueness constraints, or integrations that store IDs from another system.
---
# Identifiers and identity

Distilled from the falsehoods literature on identifiers, usernames, and external codes. Sources: https://github.com/kdeldycke/awesome-falsehood (Software Engineering, Web), https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/, and https://en.wikipedia.org/wiki/Universally_unique_identifier.

## ID-001 [high] Do not expose sequential primary keys
**Rule:** Keep internal sequences private. Expose an opaque public identifier (random token, UUIDv4, or time-ordered UUIDv7/ULID) in URLs and APIs, and authorize every access by ownership.
**Why:** Small sequential IDs leak volume and make enumeration and IDOR trivial.
**Verify:** A test fetches two resources by public ID and asserts the ID is not a small integer; an authorization test fails for a non-owner.

## ID-002 [high] Natural keys are not stable primary keys
**Rule:** Do not use email, phone, national ID, username, SKU, or domain name as the primary key. Store them as attributes with their own scoped uniqueness rules and keep a surrogate key.
**Why:** They change, are reused, are missing, or collide across systems.
**Verify:** A test changes an email or phone and keeps foreign keys intact.

## ID-003 [high] “Unique” needs a scope, and case/Unicode matter
**Rule:** Define the uniqueness scope (tenant, domain, namespace) and normalize deliberately before comparing. Use Unicode case folding and NFC/NFKC on purpose; do not lowercase everything blindly.
**Verify:** Tests cover `User@Example.com` vs `user@example.com`, `ß`/`ss`, and two tenants with the same username.

## ID-004 [medium] UUIDs and ULIDs are opaque
**Rule:** Treat UUIDs, ULIDs, and external IDs as opaque strings. Pick the version for a reason (v4 random, v7 time-ordered) and never encode business meaning in their bits or parse their layout.
**Verify:** Code does not split or substring IDs; storage accepts the canonical text or byte form defined by the library.

## ID-005 [medium] External identifiers are namespaced and reusable
**Rule:** Store the scheme or namespace with external IDs (CVE, DOI, ISBN, package name, provider ID). Do not assume a bare string is globally unique, immutable, or self-validating.
**Why:** Namespaces change, IDs are reused, and format is not proof of existence.
**Verify:** Tests store the same ID under two sources and reject unknown schemes; validation never depends on a network call.

## ID-006 [medium] Slugs and display names are not identities
**Rule:** Use slugs for routing, not identity. If a slug changes, redirect the old one; derive uniqueness from the surrogate key.
**Verify:** Renaming a title updates the slug and keeps old links working (301) or returns a documented not-found.

## ID-007 [medium] IDs can be missing, reused, or renamed
**Rule:** Model “unknown” and “not yet assigned” explicitly. Do not require an ID for every draft, and do not hard-delete identifiers that external systems may still reference.
**Verify:** Tests create a draft without an ID, assign it later, and resolve a soft-deleted ID without resurrecting data.
