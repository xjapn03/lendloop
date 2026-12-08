# LendLoop

**Borrow what you need. Lend what you don’t.**

LendLoop is a neighborhood tool-lending board: neighbors list tools, request a
date range, owners approve or decline, and automated n8n workflows handle request
notifications and overdue reminders. Built as the Fluence International full-stack
take-home with the mandated stack: **Next.js App Router, Clerk, Convex, n8n, and
TypeScript**.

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

- **Request notification:** Convex calls an n8n webhook with a Header Auth credential and a signed body hash,
  minimal payload when a request is created or changes status.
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
| Tests | Vitest, `convex-test`, Playwright, Header Auth contract script |

---

## Architecture

```mermaid
flowchart LR
  U[Neighbor / admin] -->|HTTPS| C[Caddy TLS]
  C --> N[Next.js 16]
  N -->|JWT| CL[Clerk]
  N -->|queries + mutations| CV[Convex Cloud]
  CV -->|Header Auth webhook| N8[n8n 2.x]
  N8 -->|Header Auth GET/POST| CV
  N8 --> E[SMTP / Mailpit]
  CV --- DB[(Convex DB)]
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
- **Header Auth credentials both directions** with separate secrets, a 300-second
  timestamp window, constant-time comparison, and a SHA-256 body hash. The
  secrets live in n8n Header Auth credentials and Convex env, never in the
  exported workflow JSON.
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

Both directions send a Header Auth credential plus a timestamp and a body hash:

```text
X-LendLoop-Secret: <Header Auth credential value>
X-LendLoop-Key-Id: v1
X-LendLoop-Timestamp: <unix seconds>
X-LendLoop-Body-SHA256: <hex(sha256(rawBody))>
X-LendLoop-Idempotency-Key: <eventId>   # Convex -> n8n
```

The receiving side compares the secret in constant time, rejects timestamps
outside 300 seconds, and verifies the body hash. Secrets live in n8n **Header
Auth** credentials; Convex stores the inbound value in `CONVEX_TO_N8N_SECRET` and
the outbound values in `N8N_TO_CONVEX_SECRETS` (a JSON map keyed by
`X-LendLoop-Key-Id`, which allows rotation).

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

- Reject timestamps outside 300 seconds and body hashes that do not match.
- The request workflow uses n8n’s **Raw Body** option.
- Workflows are in [`n8n/workflows/`](n8n/workflows/) and are generated by
  `npm run workflows:generate`.

Required env pairs:

| Convex | n8n |
|---|---|
| `CONVEX_TO_N8N_SECRET` | `LendLoop inbound secret` (Header Auth credential) |
| `N8N_TO_CONVEX_SECRETS` | `LendLoop outbound secret` (Header Auth credential) |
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
- `tests/webhookAuth.test.ts` — body hashing, constant-time secret comparison,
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
- `convex/tests/http.test.ts` — Header Auth POST endpoints, missing/invalid secret
  and body-hash 401, claim/result idempotency, reminder result.
- `e2e/public.spec.ts` — public smoke test (Playwright).
- `e2e/loan-flow.spec.ts` — two-user authenticated flow: list, request, approve,
  return (needs Clerk test users).
- `scripts/sign-webhook.mjs` — manual Header Auth webhook test, including 401.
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

> The local `aws-emulator` checkout was empty/broken (only `.git`), so it was not
> used. Lightsail is not emulated by LocalStack/Floci; the real AWS credits are the
> practical path. See [`docs/AWS-EMULATOR.md`](docs/AWS-EMULATOR.md).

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
- [x] Header Auth both directions; secrets in n8n credentials and Convex env.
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
