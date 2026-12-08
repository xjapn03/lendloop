# LendLoop — requirements and acceptance criteria

Status: approved for the take-home assignment.

## Goal

Build a neighborhood tool-lending board where signed-in neighbors list tools,
request date ranges, approve or decline requests, and mark loans returned.
Convex enforces authorization; n8n handles request notifications and daily
overdue reminders with signed, idempotent integration in both directions.

## Public page

| ID | Requirement (EARS) | Acceptance criteria |
|---|---|---|
| PUB-1 | The public page shall display the LendLoop name and the tagline “Borrow what you need. Lend what you don’t.” | Rendered on `/` without authentication |
| PUB-2 | The public page shall show a read-only list of available tools with name and category only. | Query returns no owner, email, description, or ID beyond what the UI needs; no owner details in DOM |
| PUB-3 | The public page shall provide a “Sign in to lend or borrow” action wired to Clerk. | Action opens Clerk sign-in or links to `/sign-in` |
| PUB-4 | The public page shall not require Clerk keys to render in local/CI builds. | Build succeeds with an empty `.env.local`; setup notice appears for auth areas |

## Authenticated experience

| ID | Requirement | Acceptance criteria |
|---|---|---|
| AUTH-1 | Only signed-in users shall list a tool. | Unauthenticated mutation is rejected; UI redirects to sign-in |
| AUTH-2 | A listing shall include name, category, condition, and short description. | Convex validators and Zod reject empty/oversized/invalid values |
| AUTH-3 | A user shall request a tool for a date range. | Inclusive overlap check rejects booked ranges; past starts and >60-day ranges rejected |
| AUTH-4 | A tool owner shall approve or decline requests for their own tools. | Non-owner mutation fails; approval re-checks overlaps transactionally |
| AUTH-5 | A participant shall mark an approved loan as returned. | Only owner, borrower, or admin; idempotent; `returnedBy` recorded |
| AUTH-6 | The dashboard shall show Browse, My listings, My requests, and Incoming requests. | Each view queries its own Convex function and has empty/error/loading states |
| AUTH-7 | Browse shall be filterable by category and show availability status. | Category filter works client-side; availability computed from approved loans |

## Roles and rules

| ID | Requirement | Acceptance criteria |
|---|---|---|
| RBAC-1 | Two roles: `admin` and `user`. | Role stored in Convex `users`; client cannot set it |
| RBAC-2 | Admin shall remove any listing, view all loans, and mark a lender trusted. | Admin-only mutations; negative tests for non-admin |
| RBAC-3 | User shall create/edit/delete only own listings and act only on own requests. | Object-level checks in every mutation; negative tests for cross-user access |
| RBAC-4 | Role assignment shall be server-controlled. | `ADMIN_EMAILS` allowlist or seed; no first-user-admin race |

## Automation

| ID | Requirement | Acceptance criteria |
|---|---|---|
| N8N-1 | Convex shall call an n8n webhook when a request is created or changes status. | Header Auth POST with eventId, timestamp, body hash; retries with backoff |
| N8N-2 | The workflow shall notify the relevant user with only needed fields. | Payload has tool name/category/dates/status, recipient name/email, actor name; no description/address/IDs |
| N8N-3 | A scheduled workflow shall fetch overdue loans, remind borrowers, and write results back. | Daily 08:00 UTC; Header Auth GET/POST; reminderKey per loan/date |
| N8N-4 | Both directions shall verify Header Auth secrets, timestamps, and body hashes. | Invalid secret/hash returns 401; timestamp window enforced; constant-time compare |
| N8N-5 | Write-backs shall be idempotent. | Repeated reminderKey/eventKey creates no duplicate row or reminder |
| N8N-6 | Failures shall be visible and retried. | n8n retry settings, Convex action retries, error workflow, admin-visible activity |
| N8N-7 | Secrets shall stay out of code and exported workflow JSON. | `.env.example` placeholders; workflow secret scan passes |

## Deliverables

- Public GitHub repository with app source, Convex functions, n8n JSON, Terraform, and docs.
- README with local setup, environment variables, architecture, security/data-minimization decisions, and production notes.
- Exported n8n workflows in `n8n/workflows/`.
- Docker Compose for local n8n and production deployment.
- Tests: date/webhook-auth unit tests, Convex RBAC/idempotency tests, Playwright public smoke test.

## Non-goals

- Payments, deposits, messaging, image uploads, phone numbers, address storage, PHI.
- Multi-tenant organizations, SSO, or mobile apps.
- Building a custom auth system instead of Clerk.
