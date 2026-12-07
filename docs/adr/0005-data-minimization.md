# ADR 0005 — Data minimization and privacy boundaries

- Status: accepted
- Date: 2026-12-07

## Context

LendLoop is unrelated to healthcare, but the reviewer is hiring for a
security-minded role in a mental-health training company. The design should show
the same instincts: collect only what the product needs, project only what each
audience needs, and keep an audit trail without turning logs into a PII store.

## Options

1. **Minimize at the query and payload boundary** (chosen).
2. Store rich profiles and filter in the UI. Rejected: the public query and n8n
   payload would still carry unnecessary data.
3. Log full payloads for debugging. Rejected: emails and messages leak into logs.

## Decision

- Public query returns only tool name, category, and availability. No owner,
  description, email, or internal ID beyond the row key.
- n8n payload includes only tool name/category, dates, status, recipient
  name/email, and actor name. No description, address, phone, or Clerk token.
- `auditLogs.metadata` stores IDs and counts, not message bodies or emails.
- Logs use IDs and status codes; Sentry/n8n errors are scrubbed of secrets.
- No PHI, payment data, addresses, or phone numbers are modeled.
- Soft-delete preserves loan history without exposing removed listings.
- Retention: demo data is disposable; production should define retention for
  audit/automation events and a deletion/export process.

## Consequences

- Positive: smaller blast radius, simpler review, less data to protect.
- Negative: some debugging requires joining IDs instead of reading payloads.
- Healthcare extension: add PHI minimization, role-based break-glass access,
  immutable audit storage, retention policy, BAA-covered vendors, and access
  reviews; do not claim HIPAA compliance for this demo.
