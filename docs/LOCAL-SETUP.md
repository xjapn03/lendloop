# Local setup

## Prerequisites

- Node.js 24+ and npm 11+
- Docker (or Podman with the Docker shim) and Compose
- A Clerk account (free tier) for the authenticated experience
- No Convex account is required for local development: Convex runs an anonymous
  local deployment.

## 1. Install

```bash
npm install
cp .env.example .env.local
```

## 2. Start Convex locally

```bash
npx convex dev
```

The first run downloads the open-source Convex backend and writes the local URLs
to `.env.local`:

```text
NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3210
NEXT_PUBLIC_CONVEX_SITE_URL=http://127.0.0.1:3211
```

Keep this terminal running. It watches `convex/` and regenerates
`convex/_generated/`.

Set the local deployment environment (one-time):

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set ADMIN_EMAILS you@example.com
npx convex env set CONVEX_TO_N8N_SECRET "$(openssl rand -hex 32)"
npx convex env set N8N_TO_CONVEX_SECRET "$(openssl rand -hex 32)"
```

Without Clerk, the public page and the backend tests still work; the dashboard
shows a setup notice instead of a broken auth screen.

## 3. Clerk

1. Create a Clerk application.
2. Enable the sign-in methods you want (email code, password, or OAuth).
3. Create a **JWT template** named `convex`.
   - Audience: `convex`.
   - Keep the default claims; Convex validates the issuer and audience.
4. Copy the publishable and secret keys into `.env.local`:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

5. Set the issuer domain in Convex (the Clerk Frontend API URL, no trailing slash):

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
```

6. Restart `npm run dev` after changing `.env.local`.

The first user whose verified email appears in `ADMIN_EMAILS` is provisioned as an
admin. No “first user wins” race.

## 4. Run the app

```bash
npm run dev
```

- Public board: <http://localhost:3000>
- Dashboard: <http://localhost:3000/dashboard>
- Health: <http://localhost:3000/api/health>

Seed demo tools (optional):

```bash
npx convex run seed:seed
```

## 5. n8n and Mailpit

```bash
cp n8n/.env.example n8n/.env
# edit n8n/.env: Postgres password, N8N_ENCRYPTION_KEY, LENDLOOP_TIMEZONE
docker compose -f n8n/compose.yaml up -d
```

Open <http://localhost:5678>, create the owner account, import the three files from
`n8n/workflows/`, and create the `LendLoop SMTP` credential pointing at Mailpit:

- Host: `mailpit`
- Port: `1025`
- TLS: off
- Auth: none

Mailpit UI: <http://localhost:8025>.

### Connecting local Convex and local n8n

- Convex local (host process) can call n8n at `http://localhost:5678`.
- n8n (inside Docker) reaches Convex HTTP actions at
  `http://host.docker.internal:3211` on Linux thanks to `extra_hosts`. Generate
  the workflows with `CONVEX_SITE_URL=http://host.docker.internal:3211 npm run
  workflows:generate` and re-import them.
- Convex **Cloud** cannot reach localhost. Use a tunnel:
  ```bash
  cloudflared tunnel --url http://localhost:5678
  ```
  Then set `N8N_WEBHOOK_URL` in Convex to the generated HTTPS URL and restart the
  workflow.

Set the Convex side:

```bash
npx convex env set N8N_WEBHOOK_URL http://localhost:5678/webhook/lendloop/request-event
# Cloud example:
# npx convex env set N8N_WEBHOOK_URL https://xxx.trycloudflare.com/webhook/lendloop/request-event
```

Set the same shared secret values in n8n env (`n8n/.env`):

| Convex | n8n |
|---|---|
| `CONVEX_TO_N8N_SECRET` | `LENDLOOP_INBOUND_SECRET` |
| `N8N_TO_CONVEX_SECRET` (or `N8N_TO_CONVEX_SECRETS`) | `LENDLOOP_OUTBOUND_SECRET` |

`n8n/compose.yaml` sets `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` so the Code nodes can
read them. HMAC-SHA256 is the primary authentication; Header Auth is optional as a
second layer.

Test the authentication:

```bash
LENDLOOP_SECRET="<inbound secret>" \
  WEBHOOK_URL="http://localhost:5678/webhook/lendloop/request-event" \
  node scripts/sign-webhook.mjs
```

An invalid secret should return HTTP 401.

## 6. Tests and checks

```bash
npm run lint
npm run typecheck
npm run test
npm run workflows:check
npm run build
```

Playwright:

```bash
npx playwright install chromium
npm run test:e2e
```

The public smoke test runs without Clerk. The authenticated specs need a Clerk
test instance and two existing test users:

```bash
export E2E_CLERK_OWNER_EMAIL=owner-test@example.com
export E2E_CLERK_BORROWER_EMAIL=borrower-test@example.com
export NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
export CLERK_SECRET_KEY=...
export NEXT_PUBLIC_CONVEX_URL=...
export NEXT_PUBLIC_CONVEX_SITE_URL=...
```

`e2e/loan-flow.spec.ts` signs in as both users, creates a listing, requests it,
approves it, verifies the borrower cannot mark it returned, and has the owner
return it. It skips when the two emails or Clerk keys are missing. The `E2E`
GitHub Actions workflow runs the same specs against a dedicated test deployment;
set the same secrets/variables and `E2E_REQUIRED=true` to make missing
configuration fail the job instead of skipping.

### n8n end-to-end flow

`npm run test:e2e:n8n` starts `n8n/compose.yaml` (n8n, Postgres, Mailpit), imports
the generated workflows and SMTP credential, and runs a fake Convex
HTTP server on `3211`. It triggers the request notification webhook and the
overdue workflow (via the Manual trigger), then asserts the claim/result calls
and the delivered Mailpit messages. It needs Docker/Podman and no secrets. The
`E2E n8n` GitHub Actions workflow runs it nightly.

## Demo an overdue reminder

The overdue workflow only acts on `approved` loans whose end date is before
"today" in `APP_TIMEZONE`. The UI does not allow requesting past dates, so use the
demo seed instead:

```bash
# Pass an address you can receive to get a real email; without it the demo
# borrower is demo-borrower@lendloop.local (records the reminder, cannot deliver).
npx convex run seed:seedOverdue '{"borrowerEmail":"you@example.com"}'
```

It idempotently creates an `approved` demo loan that ended two days ago. Then wait
for the 08:00 schedule or trigger **LendLoop — overdue reminders** in n8n with the
Manual trigger. The borrower gets the reminder, the `reminders` row flips to
`sent`, and **Admin → Automation** shows it. Re-running the same day is a no-op
(`reminderKey = loanId:date`), and the panel keeps showing "No reminders yet"
until an overdue approved loan is processed once.

## Troubleshooting

- **`Cannot find module 'convex/_generated/api'`** — run `npx convex dev` once;
  the generated folder is committed but must match the functions.
- **`CLERK_JWT_ISSUER_DOMAIN` missing** — set it on the Convex deployment, not just
  in `.env.local`.
- **Clerk keeps redirecting** — verify the JWT template is named `convex` and the
  issuer matches the deployment (dev and prod are separate).
- **n8n webhook 401** — check the raw body option, timestamp skew, and that both
  sides use the same secret.
- **No email in Mailpit** — check the SMTP credential host/port and the n8n
  execution log.
- **Convex local backend panic after a version change** — rerun `npx convex dev`;
  if it persists, remove the anonymous state only after backing up data (destructive).
