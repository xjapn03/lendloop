# ADR 0001 — Next.js, Clerk, Convex, n8n, TypeScript

- Status: accepted
- Date: 2026-12-07

## Context

The assignment mandates Next.js App Router, Clerk, Convex, n8n, and TypeScript.
The product is a small neighborhood board with a public read-only page, an
authenticated dashboard, two roles, date-range loans, and two automation flows.
The delivery window is a take-home, so operational complexity must stay low.

## Options

1. **Monolith: Next.js + Convex + n8n** (chosen). One TypeScript codebase, Convex
   provides reactive queries/mutations and transactional authorization, n8n owns
   scheduled notifications.
2. Split backend (NestJS + Postgres) plus a separate frontend. More moving parts,
   more deployment cost, and it ignores the mandated Convex stack.
3. Serverless AWS-native rewrite (Cognito, DynamoDB, Lambda, EventBridge). Strong
   AWS story but fights the explicit stack and adds integration work without
   improving the take-home.

## Decision

Use a modular monolith:

- `app/` — Next.js 16 App Router, React 19, Tailwind CSS 4.
- `convex/` — schema, queries, mutations, actions, HTTP actions.
- `components/` — small client leaves; public page is server-rendered.
- `n8n/` — importable workflows and local Docker Compose.
- `deploy/` + `infra/terraform/` — single-host AWS deployment.

Convex is the source of truth. Next.js never becomes an authorization layer; it
only renders what Convex returns and calls Convex mutations.

## Consequences

- Positive: one language, fast iteration, transactional RBAC, real-time updates,
  low local setup cost.
- Negative: Convex Cloud is outside AWS; data residency and vendor review need
  explicit discussion for production. Local development uses an anonymous Convex
  backend.
- Rollback: replace Convex functions with a Postgres/NestJS service behind the same
  API contract; keep the UI and n8n contracts unchanged.
