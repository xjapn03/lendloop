# ADR 0002 — Role-based access control inside Convex

- Status: accepted
- Date: 2026-12-07

## Context

The assignment requires two roles and explicitly says RBAC must be enforced in
Convex functions, not only in the UI. The client is untrusted and can call any
public Convex function directly.

## Options

1. **Store role and ownership checks in Convex** (chosen). Every mutation resolves
   the Clerk identity, loads the local user, and checks object ownership.
2. Trust Clerk public metadata in the JWT and skip the local user table. Faster,
   but role changes require Clerk round-trips and the token becomes the only
   authorization source.
3. Enforce only in Next.js route handlers. Rejected: Convex functions are directly
   reachable from the client.

## Decision

- `users.role` and `users.trustedLender` live in Convex.
- `getOrCreateUser` provisions from the verified Clerk identity; the client cannot
  submit role, email, or trusted state.
- `ADMIN_EMAILS` is the bootstrap allowlist. It promotes matching verified emails
  on profile creation/sync. No “first user is admin”.
- Every mutation uses `requireUser`, `requireAdmin`, `assertToolOwner`, or
  `assertParticipant`.
- Admin and ownership actions write to `auditLogs`.
- Negative tests in `convex/tests/rbac.test.ts` prove user A cannot mutate user B’s
  resources.

## Consequences

- Positive: denial happens at the data boundary; roles are auditable and easy to
  test; UI guards are defense in depth only.
- Negative: role management is another surface to operate. Production should add
  an admin review process and periodic access review.
- Rollback: if roles move to Clerk organizations, keep the Convex checks and map
  the claim into the local user record instead of trusting it directly.
