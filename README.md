# LendLoop

**Borrow what you need. Lend what you don’t.**

LendLoop is a neighborhood tool-lending board: neighbors list tools, request a
date range, owners approve or decline, and automated n8n workflows handle request
notifications and overdue reminders. Built as the Fluence International full-stack
take-home with the mandated stack: **Next.js App Router, Clerk, Convex, n8n, and
TypeScript**.

<p>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/xjapn03/lendloop/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/e2e.yml"><img alt="E2E" src="https://github.com/xjapn03/lendloop/actions/workflows/e2e.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/e2e-n8n.yml"><img alt="E2E n8n" src="https://github.com/xjapn03/lendloop/actions/workflows/e2e-n8n.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/xjapn03/lendloop/actions/workflows/codeql.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/security.yml"><img alt="Security: gitleaks + npm audit" src="https://github.com/xjapn03/lendloop/actions/workflows/security.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/xjapn03/lendloop/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/xjapn03/lendloop/actions/workflows/deploy.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-16a34a.svg"></a>
</p>

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="Clerk" src="https://img.shields.io/badge/Clerk-6C47FF?logo=clerk&logoColor=white">
  <img alt="Convex" src="https://img.shields.io/badge/Convex-EE342F?logoColor=white">
  <img alt="n8n" src="https://img.shields.io/badge/n8n-EA4B71?logo=n8n&logoColor=white">
  <img alt="AWS Lightsail" src="https://img.shields.io/badge/AWS_Lightsail-FF9900?logo=amazonwebservices&logoColor=white">
  <img alt="Terraform" src="https://img.shields.io/badge/Terraform-844FBA?logo=terraform&logoColor=white">
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js_24-339933?logo=nodedotjs&logoColor=white">
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white">
</p>

![LendLoop public board](docs/screenshots/public-board.png)

> **Deployment status:** the Lightsail demo is live in `us-east-2` at
> <https://lendloop.juanperaza.dev> (`/api/health` returns ok) with n8n at
> <https://n8n.juanperaza.dev/healthz>. Convex production and a Clerk **production**
> instance are configured (issuer `https://clerk.lendloop.juanperaza.dev`); the
> public board is seeded, the authenticated dashboard is verified with Playwright,
> and the n8n request/overdue workflows are active (SMTP uses Amazon SES in
> `us-east-2` with a verified `juanperaza.dev` identity and a custom MAIL FROM; SES
> production access is granted, so mail reaches unverified recipients). Deploys are built and shipped by
> the `Deploy` GitHub Actions workflow (GHCR → Lightsail). Sign up with the email in
> `ADMIN_EMAILS` to get the Admin tab. See
> [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## What it does

### Public board

- LendLoop name, tagline, and a read-only list of **available tools**.
- Only name, category, and availability are exposed. No owner details, emails, or
  descriptions.
- “Sign in to lend or borrow” wired to Clerk.

### Authenticated dashboard

- **Browse** all tools with availability, condition, owner reputation, and category
  filter.
- **My listings**: create, edit, and soft-delete tools.
- **My requests**: request dates, cancel pending requests, and view automation
  activity. The owner (or an admin) confirms a return.
- **Incoming requests**: approve/decline requests for your tools and confirm
  returns.
- **Admin**: remove any listing, inspect all loans, and grant/revoke the Trusted
  Lender badge.

### Roles and rules

- `user`: own listings only; act only on requests involving their own tools or
  their own borrowing. Borrowers cannot close an approved loan; only the tool
  owner or an admin marks it returned.
- `admin`: remove any listing, view all loans, manage Trusted Lender.
- Authorization is enforced **inside Convex functions** with object-level checks.
  UI guards are defense in depth, never the policy.

### Automation

- **Request notification:** Convex calls an n8n webhook with an HMAC-SHA256
  signature and a 300-second replay window, minimal payload when a request is
  created or changes status.
- **Overdue reminders:** n8n runs daily at 08:00 in `APP_TIMEZONE` (default
  `America/Bogota`), POSTs to a signed Convex endpoint, emails borrowers, and
  writes the result back as `sent` or `failed`.
- **Send idempotency:** Convex records a pending event and n8n claims it before
  emailing. A retry after a timeout sees `processing`/`sent` and skips, so the
  borrower does not get a duplicate.
- **Visible failures:** failed reminders and notification events are stored in
  Convex and shown in the admin **Automation** panel, even when SMTP is down.
- **Error workflow:** failed runs are visible in n8n and emailed to the operator;
  `npm run workflows:link-error` links it through the n8n API instead of a manual
  UI step.
- **Idempotent write-backs:** `reminderKey` and event keys prevent duplicate rows
  and reminders.
- **Tool removal:** pending requests are cancelled; admins can force-cancel
  approved loans, notify their borrowers, and stop reminders for that tool.
- **Activity timeline:** each request shows “Request approved”, “Overdue reminder
  sent 2 days ago”, and failures.

---

## Stack

| Layer | Choice |
|---|---|
| UI | Next.js 16 App Router, React 19, Tailwind CSS 4, TypeScript strict |
| Auth | Clerk (`@clerk/nextjs`) with a `convex` JWT template |
| Data + backend | Convex (schema, queries, mutations, actions, HTTP actions) |
| Automation | n8n 2.x self-hosted, Postgres 17, Mailpit for local email |
| AWS | Lightsail 2 GB, static IP, Caddy TLS, Terraform, GHCR, GitHub Actions |
| Observability | Structured logs, `/api/health`, n8n error workflow (email + Discord), admin automation health |
| Tests | Vitest, `convex-test`, Playwright, HMAC contract script |

---

## Architecture

```mermaid
flowchart LR
  U[Neighbor / admin] -->|HTTPS| C[Caddy TLS]
  C --> N[Next.js 16]
  N -->|JWT| CL[Clerk]
  N -->|queries + mutations| CV[Convex Cloud]
  CV -->|HMAC webhook| N8[n8n 2.x]
  N8 -->|HMAC GET/POST| CV
  N8 --> E[SMTP / Mailpit]
  CV --- DB[(Convex DB)]
```

Automation is signed in both directions and idempotent end to end:

```mermaid
sequenceDiagram
  autonumber
  participant U as Neighbor
  participant N as Next.js
  participant C as Convex
  participant W as n8n
  participant M as SES / SMTP
  U->>N: Create / approve / decline a request
  N->>C: Mutation (object-level RBAC)
  C->>C: Record automationEvent (idempotency key)
  C->>W: POST webhook (HMAC-SHA256, 300s window)
  W->>W: Verify signature and claim eventId (lease)
  W->>M: Send notification email
  W->>C: Write result (sent / failed, idempotent)
  Note over C,W: Daily overdue reminder (08:00 app timezone)
  W->>C: GET overdue loans (HMAC)
  C-->>W: Loan list (minimal fields)
  W->>M: Email each borrower
  W->>C: Write reminder result (reminderKey = loanId:date)
```

Read the full C4 views, request/overdue sequences, and data model in
[`docs/architecture/README.md`](docs/architecture/README.md).

### Data model

- `users` — Clerk token identifier, name, email, role, trustedLender.
- `tools` — owner, name, category, condition, description, soft-delete.
- `loanRequests` — tool, owner, borrower, date-only range, status, returnedBy.
- `reminders` — `reminderKey = loanId:date`, status, provider message id.
- `automationEvents` — idempotency key, status, attempts, lease token/until,
  last error.
- `auditLogs` — admin and ownership actions, IDs only (no message bodies).

Dates are stored as `YYYY-MM-DD` (date-only), not instants. User-facing “today”
uses `APP_TIMEZONE` (default `America/Bogota`), so an evening request in Bogotá
is not rejected as “in the past” just because UTC has rolled over.

---

## Security highlights

- **Object-level authorization in Convex** for every mutation: `requireUser`,
  `requireAdmin`, `assertToolOwner`.
- **No client-supplied role or owner.** The local user is provisioned from the
  verified Clerk identity; admin bootstrap uses an `ADMIN_EMAILS` allowlist.
- **HMAC-SHA256 signatures both directions** with separate shared secrets, a
  300-second timestamp window, constant-time comparison, and `X-LendLoop-Key-Id`
  rotation. The secrets live in n8n and Convex environment variables, never in
  the exported workflow JSON.
- **Idempotent automation** with `reminderKey` and event keys; retries do not
  duplicate reminders or rows.
- **Data minimization:** public query projection; minimal n8n payload; no
  descriptions, addresses, phones, or tokens in automation; audit metadata stores
  IDs and counts.
- **Secrets:** Convex env, n8n env/credentials, GitHub secrets, host `.env` at
  `600`; exported workflows contain placeholders only and are scanned in CI.
- **Hardening:** security headers, non-root container, pinned dependencies with a
  `ws` override for a transitive advisory, `npm audit`, gitleaks, no secrets in
  logs.

See [`docs/security/threat-model.md`](docs/security/threat-model.md) for the
STRIDE-lite table and residual risks.

---

## Automation contract

Both directions sign the exact request shape
`timestamp.method.path.sha256(rawBody)` with HMAC-SHA256:

```text
X-LendLoop-Signature: sha256=<hex>
X-LendLoop-Key-Id: v1
X-LendLoop-Timestamp: <unix seconds>
X-LendLoop-Idempotency-Key: <eventId>   # Convex -> n8n
```

The receiving side selects the shared secret by `X-LendLoop-Key-Id`
(Convex: `N8N_TO_CONVEX_SECRETS`; n8n: optional `LENDLOOP_INBOUND_SECRETS`,
otherwise `LENDLOOP_INBOUND_SECRET`), recomputes the canonical string, compares
in constant time, and rejects timestamps outside 300 seconds. Secrets live in
n8n and Convex environment variables, never in the exported workflow JSON.

The request workflow claims `eventId` before sending and writes the result back;
the same key is safe to retry. The claim carries a `deliveryId` (the n8n execution
id) and a 120-second lease. If a worker disappears after claiming, the lease
expires and a five-minute reaper marks the event `failed` with `lease_expired`
and retries it while attempts remain. Results include the lease token, so a stale
worker cannot overwrite a newer attempt. Notifications are therefore
**at-least-once**: a crash after the provider accepted the email but before the
result was recorded can produce a rare duplicate, which is visible in the admin
panel instead of silently losing the notification.

Operator alerts go to **Discord** (`DISCORD_ALERT_WEBHOOK_URL` in Convex) and to
the error workflow’s SMTP email. The admin **Automation** panel also shows a
health banner with failed events, stale leases, failed reminders, and the last
error, so a dead SMTP does not hide automation failures.

- Reject timestamps outside 300 seconds and signatures that do not match.
- The request workflow uses n8n’s **Raw Body** option.
- Workflows are in [`n8n/workflows/`](n8n/workflows/) and are generated by
  `npm run workflows:generate`.

Required env pairs:

| Convex | n8n |
|---|---|
| `CONVEX_TO_N8N_SECRET` | `LENDLOOP_INBOUND_SECRET` |
| `N8N_TO_CONVEX_SECRETS` | `LENDLOOP_OUTBOUND_SECRET` |
| `APP_TIMEZONE` | `LENDLOOP_TIMEZONE` (n8n config) |
| `DISCORD_ALERT_WEBHOOK_URL` (optional) | `LendLoop Discord alerts` credential |
| — | `N8N_API_KEY` (only for `workflows:link-error`) |

---

## Local quickstart

```bash
npm install
cp .env.example .env.local

# Terminal 1: Convex local backend (no account required)
npx convex dev

# Terminal 2: Next.js
npm run dev
```

Open <http://localhost:3000>. The public board works without Clerk; the dashboard
shows a setup notice until Clerk keys are configured. Convex writes the local URLs
to `.env.local`.

Seed demo tools:

```bash
npx convex run seed:seed
```

### Clerk

1. Create a Clerk app and copy the publishable/secret keys into `.env.local`.
2. Create a JWT template named `convex` with audience `convex`.
3. Set the issuer on the Convex deployment:
   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
   npx convex env set ADMIN_EMAILS you@example.com
   ```
4. Restart `npm run dev`.

### n8n local

```bash
cp n8n/.env.example n8n/.env
docker compose -f n8n/compose.yaml up -d
```

Open <http://localhost:5678>, import the three workflows, create the
`LendLoop SMTP` credential against Mailpit (`mailpit:1025`, no TLS/auth), and link
the error workflow with `npm run workflows:link-error` (or the UI). Mailpit:
<http://localhost:8025>.

Convex Cloud cannot reach `localhost`. Use `cloudflared tunnel --url
http://localhost:5678` or deploy n8n to Lightsail. Full walkthrough:
[`docs/LOCAL-SETUP.md`](docs/LOCAL-SETUP.md).

---

## Tests and quality gates

```bash
npm run lint
npm run typecheck
npm run test
npm run workflows:check
npm run build
```

- `tests/dates.test.ts` — date-only parsing, overlaps, 60-day limit, app timezone.
- `tests/webhookAuth.test.ts` — HMAC verification with a keyed secret map,
  timestamp window, and keyed secret rotation.
- `convex/tests/rbac.test.ts` — cross-user denial, owner-only approval and return,
  overlap conflict, admin-only actions, soft delete.
- `convex/tests/removal.test.ts` — owner block with approved loans, admin
  force-cancel, deleted-tool reminders.
- `convex/tests/automation.test.ts` — one reminder per loan/date, no duplicates
  after `sent`, no starvation, failed reminders recorded.
- `convex/tests/lease.test.ts` — processing lease recovery, stale lease reaping.
- `convex/tests/adminHealth.test.ts` — failed/stale counts and admin-only access.
- `convex/tests/validators.test.ts` — every constants value is accepted by the
  schema; unknown values are rejected.
- `convex/tests/http.test.ts` — HMAC-signed POST endpoints, missing/invalid
  signature and stale-timestamp 401, claim/result idempotency, reminder result.
- `e2e/public.spec.ts` — public smoke test (Playwright).
- `e2e/loan-flow.spec.ts` — two-user authenticated flow: list, request, approve,
  return (needs Clerk test users).
- `scripts/sign-webhook.mjs` — manual HMAC webhook test, including 401.
- `scripts/e2e-n8n.mjs` — Docker + Mailpit end-to-end run of the real n8n
  workflows against a fake Convex HTTP server (`npm run test:e2e:n8n`).

CI runs lint, typecheck, tests, workflow secret scan, and build. The `E2E`
workflow runs Playwright against a test Convex/Clerk deployment when its secrets
are configured (and can be made mandatory with `E2E_REQUIRED=true`). The `E2E n8n`
workflow runs nightly (and on demand) with Docker, n8n, Postgres, and Mailpit; it
needs no secrets. Deployment is a separate gated workflow.

---

## AWS deployment and cost

**Recommended:** one Lightsail `small_2_0` (2 GB) running Caddy + Next.js + n8n +
Postgres for n8n. Convex Cloud and Clerk remain managed.

| Monthly item | Approx. |
|---|---:|
| Lightsail 2 GB | $12 |
| Static IP (attached) | $0 |
| Snapshot ~20 GB | $1 |
| Route 53 zone + domain (optional) | ~$1.50 |
| Convex/Clerk/n8n free tiers; SES | ~$0 at demo volume |
| **Total** | **~$14–15** |

AWS Builder credits can cover eligible usage while they last; confirm eligibility
and still set a **$20/month budget alert**. Details and trade-offs:
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/cost.md`](docs/cost.md).

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```

The GitHub Actions deploy workflow builds the image, pushes to GHCR, writes the
host `.env`, pulls, restarts, and smoke-tests `/api/health`. See
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for required secrets and the n8n
production checklist.

### How this maps to the services in the brief

The take-home runs on one Lightsail host for cost and reproducibility, but the
same design moves to the managed AWS services the brief highlights:

- **Lambda + API Gateway** — the `/api/health` route and the signed automation
  HTTP endpoints can run as Lambda functions behind API Gateway. Convex actions
  already call signed URLs, so only the host changes. Use a Lambda authorizer or
  the API Gateway auth check for the same contract.
- **ECS Fargate + ALB** — the Next.js standalone container and n8n (queue mode)
  fit on Fargate services behind an ALB. This removes the single-host failure
  domain and lets CI roll tasks without SSH. Caddy is replaced by the ALB + ACM.
- **Cognito** — a drop-in alternative to Clerk for user pools and hosted UI.
  API Gateway JWT authorizers validate Cognito tokens; Convex accepts a custom
  JWT issuer, so the local `users` provisioning and RBAC stay the same.
- **RDS for PostgreSQL** — replace the n8n container database with RDS
  (Multi-AZ, automated backups, point-in-time recovery). Convex remains the
  application datastore.
- **SES** — transactional email for request and overdue notifications, with DKIM,
  a custom MAIL FROM, and a suppression list. The n8n SMTP credential points at
  the SES SMTP endpoint.
- **SQS + DLQ / EventBridge Scheduler** — an outbox and dead-letter queue for
  notifications, and EventBridge Scheduler instead of the n8n cron trigger.
- **Secrets Manager + SSM** — webhook secrets, SMTP credentials, and the Convex
  deploy key instead of host environment files.
- **CloudWatch** — logs, metrics, alarms, and a dashboard for the automation
  failure rate; `/api/health` becomes an ALB or Route 53 health check.

---

## Repository layout

```text
app/                    Public page, Clerk pages, dashboard, health
components/             UI and dashboard components
convex/                 Schema, functions, HTTP actions, auth, tests
n8n/                    Docker Compose, env example, workflows, README
deploy/                 Production Compose + Caddyfile
infra/terraform/        Lightsail, static IP, firewall, DNS, cloud-init
docs/                   ADRs, architecture, threat model, setup, runbook, cost
scripts/                Signed webhook test, workflow generator/secret scan
tests/                  Unit tests
e2e/                    Playwright tests
```

---

## Decisions

- [ADR 0001 — stack and architecture](docs/adr/0001-stack-and-architecture.md)
- [ADR 0002 — RBAC inside Convex](docs/adr/0002-rbac-in-convex.md)
- [ADR 0003 — signed, idempotent n8n integration](docs/adr/0003-signed-idempotent-automation.md)
- [ADR 0004 — AWS Lightsail single host](docs/adr/0004-aws-lightsail-single-host.md)
- [ADR 0005 — data minimization](docs/adr/0005-data-minimization.md)

Operational email setup: [`docs/SES-SETUP.md`](docs/SES-SETUP.md).

---

## Evidence & walkthrough

Live demo: <https://lendloop.juanperaza.dev> · health: `/api/health` · n8n:
<https://n8n.juanperaza.dev/healthz>. The captures below are ordered the way a
reviewer should read the take-home: public page → auth → dashboard → RBAC/admin
→ n8n workflows → email → infrastructure. Each one maps back to a brief
requirement.

> **Privacy note:** real contact addresses, a personal name and the AWS account
> id were redacted in these captures. The public board intentionally exposes only
> name, category and availability — never owner details.

| # | Brief requirement | Evidence |
|---|---|---|
| 1 | Public page: LendLoop, tagline, read-only tools (name/category), Clerk CTA | [§1](#1-public-page) |
| 2 | Clerk authentication (email code + Google) | [§2](#2-authentication-clerk) |
| 3 | Browse with availability + category filter, My listings, My requests, Incoming | [§3](#3-authenticated-dashboard) |
| 4 | Admin: remove any listing, all loans, Trusted Lender; users restricted to their own | [§4](#4-roles--admin-rbac) |
| 5 | n8n: request notification + overdue reminders | [§5](#5-automation-with-n8n) |
| 6 | Secure integration: HMAC, env/credentials, idempotency, visible failures | [§6](#6-automation-hardening) |
| 7 | Transactional email via Amazon SES | [§7](#7-transactional-email-ses) |
| 8 | AWS production deploy (depth beyond the brief) | [§8](#8-infrastructure-aws) |

### 1. Public page

Signed-out visitors get the LendLoop name and tagline, the read-only list of
tools with **only** name, category and availability (no owner, email or
description), category chips, and the **Sign in to lend or borrow** button wired
to Clerk. This is the data-minimization contract in practice. The board is shown
as the hero screenshot at the top of this README.

### 2. Authentication (Clerk)

Clerk owns the session; Convex provisions the local user from the verified
identity and never trusts a client-supplied role or owner.

<details>
<summary>Sign-in dialog, email one-time code and Google</summary>

<img src="docs/screenshots/lenloop-SignIn.png" width="720" alt="Clerk sign-in dialog with Google and email options">

<img src="docs/screenshots/lenloop-SignIn-email.png" width="520" alt="Email sign-in step">

<img src="docs/screenshots/lenloop-SignIn-email-6dcode.png" width="520" alt="Email one-time code verification">

<img src="docs/screenshots/lenloop-SignIn-email-6dcode-1.png" width="520" alt="Email one-time code verification, second capture">

<img src="docs/screenshots/lenloop-SignIn-google.png" width="420" alt="Google account picker for sign-in">

<img src="docs/screenshots/lenloop-SignIn-google-1.png" width="420" alt="Google account picker, second capture">

<img src="docs/screenshots/lenloop-SignIn-google.jpeg" width="420" alt="Google account picker, third capture">

</details>

### 3. Authenticated dashboard

Signed-in users get Browse (availability, condition, owner reputation, category
filter), My listings, My requests and Incoming requests, with per-user counters.

<img src="docs/screenshots/lenloop-SignIn-userdashboard.png" width="420" alt="Authenticated dashboard with Browse, My listings, My requests and Incoming tabs">

### 4. Roles & admin (RBAC)

Authorization is enforced **inside Convex** with object-level checks; the UI is
defense in depth. Admins can remove any listing, inspect every loan and
grant/revoke the Trusted Lender badge, while users act only on their own tools
and requests. Emails in these admin captures are redacted.

<img src="docs/screenshots/lenloop-admin-dashboard.png" width="900" alt="Admin neighbors table with roles and Trusted Lender controls; emails redacted">

<details>
<summary>All loans and the automation health panel</summary>

<img src="docs/screenshots/lenloop-admin-dashboard-1.png" width="900" alt="Admin view of all loans across statuses with remove-listing controls">

<img src="docs/screenshots/lenloop-admin-dashboard-2.png" width="900" alt="Admin automation panel showing notification events and overdue reminders with a healthy status">

</details>

### 5. Automation with n8n

Two required workflows plus an error workflow, all published and run against the
real Convex HTTP endpoints.

<details open>
<summary>Request notification — signed webhook → claim → email → write-back</summary>

<img src="docs/screenshots/n8n-reqnotification-workflow.png" width="900" alt="n8n request notification workflow: verify request, claim notification, send email, write result, respond 200/401/500">

</details>

<details open>
<summary>Overdue reminders — daily 08:00 → fetch overdue → email → write result</summary>

<img src="docs/screenshots/n8n-reminders-workflow.png" width="900" alt="n8n overdue reminders workflow triggered daily at 08:00 America/Bogota, fetching overdue loans and emailing borrowers">

</details>

<img src="docs/screenshots/n8n-home.png" width="900" alt="n8n overview listing the three published LendLoop workflows and execution statistics">

To reproduce an overdue reminder, create an overdue demo loan and run the
workflow once (or wait for 08:00 `APP_TIMEZONE`); the admin Automation panel then
shows the `sent` reminder:

```bash
npx convex run seed:seedOverdue '{"borrowerEmail":"you@example.com"}'
```

See [`docs/LOCAL-SETUP.md`](docs/LOCAL-SETUP.md#demo-an-overdue-reminder).

### 6. Automation hardening

Signatures, secrets, idempotency and visible failures:

- **HMAC-SHA256 both directions**, 300-second window, constant-time compare,
  `X-LendLoop-Key-Id` rotation.
- **Secrets live in n8n credentials and Convex env**, never in the exported JSON
  (the credentials screen shows names only).
- **Idempotent write-backs** with `eventId` claims, leases and `reminderKey`.
- **Failures are visible**: error workflow (email + Discord) and the admin
  Automation panel.

**Take-home assignment — failed runs surface in Discord (operator alert):**

<img src="docs/screenshots/n8n-errorhandler-notification-discord.png" width="780" alt="Take-home assignment evidence: the LendLoop error workflow posts a failure alert to Discord">

<details>
<summary>Error workflow, executions and credentials</summary>

<img src="docs/screenshots/n8n-errorhandler-workflow.png" width="900" alt="n8n error handler workflow sending email and Discord alerts">

<img src="docs/screenshots/n8n-executions.png" width="900" alt="n8n execution log showing successful request-notification and error-handler runs">

<img src="docs/screenshots/n8n-credentials.png" width="900" alt="n8n credentials list showing SMTP, Discord and inbound/outbound secret entries by name only">

</details>

### 7. Transactional email (SES)

Request-created, approved and declined notifications are delivered through
Amazon SES with TLS. Personal recipient addresses and the operator's name are
redacted.

<details>
<summary>Request, approved and declined emails</summary>

<img src="docs/screenshots/email-request.png" width="900" alt="Request-created notification email; recipient name redacted">

<img src="docs/screenshots/email-approved.jpeg" width="380" alt="Request-approved notification email; recipient address and name redacted">

<img src="docs/screenshots/email-declined.jpeg" width="430" alt="Request-declined notification email; recipient name redacted">

</details>

### 8. Infrastructure (AWS)

One Lightsail instance runs Caddy + Next.js + n8n + Postgres; Convex Cloud and
Clerk stay managed. SES is verified with a custom MAIL FROM and production
access.

<details>
<summary>Lightsail instance and networking, SES setup and usage</summary>

<img src="docs/screenshots/aws-lightsail-instance.png" width="900" alt="AWS Lightsail instance running; account identifiers redacted">

<img src="docs/screenshots/aws-lightsail-networking.png" width="900" alt="AWS Lightsail networking configuration">

<img src="docs/screenshots/aws-SES-setup.png" width="900" alt="Amazon SES completed setup tasks; verified address and account id redacted">

<img src="docs/screenshots/aws-SES-usage.png" width="900" alt="Amazon SES daily usage and sending statistics">

</details>

---

## Assignment checklist

- [x] Public page with LendLoop name, tagline, read-only tool list (name/category), Clerk CTA.
- [x] Authenticated listing with name, category, condition, description.
- [x] Date-range borrow requests.
- [x] Approve/decline on own tools; mark returned.
- [x] All tools with availability; category filter.
- [x] My listings, My requests, Incoming requests.
- [x] Admin: remove any listing, view all loans, Trusted Lender.
- [x] User: own listings only; own requests only.
- [x] RBAC enforced in Convex, with negative tests.
- [x] Two n8n workflows (notification + overdue) plus an error workflow.
- [x] HMAC-SHA256 both directions; secrets in n8n and Convex env.
- [x] Idempotent write-backs; retries and visible failures.
- [x] Bonus: recent automation activity per loan.
- [x] GitHub repository, exported workflow JSON, README with setup/architecture/security.
- [x] Production note.

## What I would change for production

See [`docs/PRODUCTION.md`](docs/PRODUCTION.md): multi-AZ containers, n8n queue mode,
an outbox/DLQ, OIDC/SSM instead of SSH, Secrets Manager, WAF/rate limits, CSP,
retention/deletion policy, and a data-residency decision for Convex.

## License

MIT. See [`LICENSE`](LICENSE).
