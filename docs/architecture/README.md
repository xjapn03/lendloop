# Architecture

## C4 context

```mermaid
flowchart LR
  neighbor[Neighbor / lender / borrower] -->|HTTPS| app[LendLoop Next.js]
  admin[Administrator] -->|HTTPS| app
  app -->|JWT| clerk[Clerk]
  app -->|queries + mutations| convex[Convex Cloud]
  convex -->|Header Auth webhook| n8n[n8n 2.x self-hosted]
  n8n -->|signed GET/POST| convex
  n8n --> mail[SMTP / Mailpit / Resend]
  convex --- db[(Convex database)]
  app -.-> sentry[Sentry / logs]
  n8n -.-> alerts[Error workflow email]
```

## Containers

| Container | Responsibility | Trust boundary |
|---|---|---|
| Next.js 16 (App Router) | Public board, dashboard, Clerk UI, health route | Browser-facing; never the authorization source |
| Clerk | Identity provider, JWT template `convex` | External identity trust domain |
| Convex | Schema, queries, mutations, actions, HTTP actions, RBAC | Authoritative application boundary |
| n8n | Webhook receiver, scheduled reminder workflow, error workflow, email | Automation trust domain; Header Auth + body hash only |
| Caddy | TLS termination, reverse proxy, security headers | Edge |
| Postgres | n8n state only (not app data) | Private Compose network |
| Lightsail | Single host for Next.js + n8n + Postgres | AWS account boundary |

## Request flow

```mermaid
sequenceDiagram
  participant B as Borrower (Next.js)
  participant C as Convex
  participant N as n8n
  participant E as Email
  B->>C: requests.create(toolId, dates)
  C->>C: verify Clerk identity, ownership, overlap
  C->>C: insert pending + auditLog
  C-->>B: requestId
  C->>N: POST Header Auth request.created (minimal payload)
  N->>N: verify Header Auth + timestamp + body hash
  N->>E: send notification
  N-->>C: 200
  C->>C: automationEvents = sent
```

## Overdue flow

```mermaid
sequenceDiagram
  participant S as n8n schedule
  participant C as Convex
  participant N as n8n
  participant E as Email
  S->>N: daily 08:00 UTC
  N->>C: GET /automation/overdue?date=… (Header Auth)
  C->>C: prepareOverdue inserts pending reminder once
  C-->>N: reminders[] (minimal fields)
  N->>E: send reminder per borrower
  N->>C: POST /automation/reminder-result (Header Auth)
  C->>C: completeReminder idempotent by reminderKey
```

## Data model

| Table | Key fields | Indexes |
|---|---|---|
| `users` | Clerk `tokenIdentifier`, name, email, role, trustedLender | `by_token`, `by_email` |
| `tools` | ownerId, name, category, condition, description, isDeleted | `by_owner`, `by_category`, `by_deleted` |
| `loanRequests` | toolId, ownerId, borrowerId, startDate, endDate, status, returnedBy | `by_tool`, `by_borrower`, `by_owner`, `by_tool_status`, `by_status_end` |
| `reminders` | loanId, borrowerId, reminderKey, reminderDate, status | `by_key`, `by_loan` |
| `automationEvents` | idempotencyKey, kind, requestId/loanId, status, attempts | `by_key`, `by_request`, `by_loan` |
| `auditLogs` | actorId, action, entityType, entityId, metadata | `by_entity`, `by_actor` |

Dates are date-only `YYYY-MM-DD` strings, not instants. The demo treats “today” as
UTC; production would add a configurable business timezone and display it per user.

## Design notes

- **Convex is the policy engine.** Next.js guards are UX; every mutation checks
  identity and object ownership again.
- **Public projection.** `tools.listPublic` returns name/category/availability only.
- **Transactional approval.** `approve` re-reads approved loans and rejects overlaps
  inside the mutation, not in the UI.
- **Soft delete.** Removing a tool cancels pending requests but keeps loan/audit
  history.
- **Idempotent automation.** Event and reminder keys are read-then-write inside
  serializable Convex mutations. `completeReminder` is a no-op after `sent`.
- **No queue for v1.** Convex scheduled actions plus n8n retries are enough for the
  demo; production would add a queue/DLQ for durable delivery.
