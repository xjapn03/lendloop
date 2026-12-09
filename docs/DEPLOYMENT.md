# AWS deployment

The recommended shape is a single Lightsail instance running Caddy, the Next.js
standalone image, n8n, and Postgres for n8n. Convex Cloud and Clerk stay managed.
Estimated cost: **~$14–15/month** plus an optional domain.

## Current demo

- App: <https://lendloop.juanperaza.dev> (`/api/health` returns ok)
- n8n: <https://n8n.juanperaza.dev/healthz>
- Instance: Lightsail `small_2_0`, Ubuntu 24.04, `us-east-2`, static IP `13.184.65.44`
- Budget: `LendLoopMonthly`, $20/month, alerts at 80% actual and 100% forecasted
- DNS: Cloudflare `juanperaza.dev`; `lendloop` and `n8n` are **DNS only** A records
  to the static IP. Clerk uses `clerk.lendloop`, `accounts.lendloop`,
  `clkmail.lendloop`, the DKIM CNAMEs, and `_dmarc.lendloop` (all DNS only).
- Data: Convex production deployment `colorless-cat-417` with demo tools seeded
- Auth: Clerk **production** instance on `lendloop.juanperaza.dev` with a `convex`
  JWT template. The Convex issuer is `https://clerk.lendloop.juanperaza.dev`.
  Users from the old development instance do not migrate; sign up again with the
  email in `ADMIN_EMAILS` to receive the Admin role.
- n8n: the instance is live; the three workflows are imported, the request and
  overdue workflows are active, and the error workflow is linked. The owner account
  is configured. SMTP uses Amazon SES in `us-east-2` with the verified `juanperaza.dev`
  identity and `mail.juanperaza.dev` as the custom MAIL FROM. SES production access
  is granted, so real borrowers receive mail.
- Deploys: the `Deploy` workflow builds the image, pushes it to GHCR, and deploys
  over SSH. It logs the host in to GHCR with the short-lived workflow token and
  logs out after the pull, so no long-lived registry PAT is stored on the host.

## AWS Builder credits

Yes, AWS Builder credits can cover the demo while they last. Before applying:

1. Confirm the credits are active and eligible for Lightsail, Route 53, and
   snapshots in the account and region you will use.
2. Set an AWS Budget alert at **$20/month**.
3. Use a dedicated demo account/project; do not attach credits to a shared
   production account without approval.
4. Tear down the instance and snapshots when the interview process ends.

Credits do not remove the need for cost guardrails: an accidental ALB/NAT/RDS
would still consume budget.

## Prerequisites

- AWS account with Lightsail permissions
- A domain or subdomain you control (e.g. `lendloop.example.com`, `n8n.example.com`)
- Terraform 1.6+
- An SSH key pair
- Clerk **production** instance and keys
- Convex production deployment (`npx convex deploy`)
- A GHCR package; the deploy workflow authenticates the host with the short-lived
  workflow token, so no manual registry login is required.

## 1. Terraform

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
# edit: ssh_cidr (your IP/32), ssh_public_key, domains, optional hosted_zone_id
terraform init
terraform plan -out=tfplan
terraform apply tfplan
```

Outputs include the static IP, URLs, and SSH command. Point DNS A records at the
static IP if you did not provide a Route 53 zone.

The instance gets:

- Ubuntu 24.04, Docker + Compose, Caddy via Compose
- 2 GB swap, fail2ban, unattended upgrades
- Firewall: 22 restricted, 80/443 public
- `/opt/lendloop` for the deployment files

## 2. Convex production

```bash
npx convex deploy
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.yourdomain.com
npx convex env set ADMIN_EMAILS you@example.com
npx convex env set APP_TIMEZONE America/Bogota
npx convex env set N8N_WEBHOOK_URL https://n8n.example.com/webhook/lendloop/request-event
INBOUND=$(openssl rand -hex 32)
OUTBOUND=$(openssl rand -hex 32)
npx convex env set CONVEX_TO_N8N_SECRET "$INBOUND"
npx convex env set N8N_TO_CONVEX_SECRETS "{\"v1\":\"$OUTBOUND\"}"
npx convex env set DISCORD_ALERT_WEBHOOK_URL "https://discord.com/api/webhooks/..."  # optional but recommended
```

The issuer is the Clerk production Frontend API URL (`https://clerk.<domain>`),
not the development `*.clerk.accounts.dev` host. Set the n8n environment:
`LENDLOOP_INBOUND_SECRET` = `CONVEX_TO_N8N_SECRET` and
`LENDLOOP_OUTBOUND_SECRET` = the `v1` entry in `N8N_TO_CONVEX_SECRETS`. The
generated Code nodes sign and verify HMAC-SHA256 with these shared secrets;
`N8N_BLOCK_ENV_ACCESS_IN_NODE` must be `false`. Header Auth credentials are
optional as a second layer; the HMAC signature is the primary authentication.

## 3. GitHub Actions

Environment **secrets** (environment `production`):

| Secret | Purpose |
|---|---|
| `SSH_HOST` | Lightsail static IP |
| `SSH_USER` | `ubuntu` |
| `SSH_PRIVATE_KEY` | Deploy key |
| `CLERK_SECRET_KEY` | Runtime auth (secret) |
| `POSTGRES_PASSWORD` | n8n database (secret) |
| `N8N_ENCRYPTION_KEY` | n8n credential encryption (secret) |
| `AWS_DEPLOY_ROLE_ARN` | GitHub OIDC role that opens/closes the runner SSH port |

Environment **variables** (not secrets): `APP_DOMAIN`, `N8N_DOMAIN`, `ACME_EMAIL`,
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CONVEX_URL`,
`NEXT_PUBLIC_CONVEX_SITE_URL`, `NEXT_PUBLIC_APP_URL`, `LENDLOOP_TIMEZONE`,
`AWS_REGION` (`us-east-2`), `LIGHTSAIL_INSTANCE`
(`lendloop-app`). The `NEXT_PUBLIC_*` values are intentionally public and
are baked into the image at build time.

The deploy workflow builds the image, pushes to GHCR, writes `/opt/lendloop/.env`
with `600` permissions, copies the Compose/Caddy files, pulls, restarts, and
smoke-tests `/api/health`. Both jobs use the `production` environment so the
environment variables reach the build. The deploy job authenticates the host to
GHCR with the short-lived workflow `GITHUB_TOKEN` (passed over stdin, never in
logs) and logs out after the pull, so no long-lived registry PAT is stored on the
host.

The Lightsail firewall keeps SSH closed to the internet. The deploy job assumes an
AWS IAM role via GitHub OIDC (`AWS_DEPLOY_ROLE_ARN`) whose only permissions are
`lightsail:OpenInstancePublicPorts`, `lightsail:CloseInstancePublicPorts`, and
`lightsail:GetInstancePortStates`. It opens port 22 only for the runner's public
IP, deploys, and closes that CIDR in an `if: always()` cleanup step. No long-lived
AWS access keys are stored in GitHub.

## 4. n8n production

After the first deploy:

1. Open `https://n8n.example.com`, create the owner account. Set
   `LENDLOOP_TIMEZONE=America/Bogota` (or your zone) so the 08:00 schedule and
   the date sent to Convex match the neighborhood.
2. Create or update the `LendLoop SMTP` credential with the SES SMTP endpoint and
   credentials. See [`SES-SETUP.md`](SES-SETUP.md).
3. Create the `LendLoop Discord alerts` credential (Discord → Webhook URL) and
   select it in the error workflow’s **Discord alert** node. The error workflow
   posts to both email and Discord; one channel failing does not stop the other.
4. Set n8n env `LENDLOOP_INBOUND_SECRET` (Convex `CONVEX_TO_N8N_SECRET`) and
   `LENDLOOP_OUTBOUND_SECRET` (the `v1` value in `N8N_TO_CONVEX_SECRETS`), with
   `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`. HMAC is the primary auth; Header Auth is
   optional as a second layer.
5. Import the three workflow JSON files. HMAC needs no credential selection;
   select the SMTP and Discord credentials on their nodes.
6. Link the error workflow with `N8N_BASE_URL=... N8N_API_KEY=... npm run workflows:link-error` (or the UI).
7. Activate the request and overdue workflows.
8. Run an authenticated test with `scripts/sign-webhook.mjs` against the public webhook.

`N8N_ENCRYPTION_KEY` must stay stable. Back it up with the Postgres volume; without
it, stored credentials are unreadable.

## 5. Post-deploy checks

```bash
curl -fsS https://lendloop.example.com/api/health
curl -fsS https://n8n.example.com/healthz
```

- Sign in with the admin email; verify the Admin tab appears.
- Optional demo polish: transfer the seeded listings to the real admin account
  after the first production sign-in:
  ```bash
  npx convex run seed:assignDemoToolsToEmail '{"email":"you@example.com"}'
  ```
- Create a tool, request it from a second user, approve, return.
- Check n8n Executions and Mailpit/provider logs.
- Create an overdue loan (or invoke `prepareOverdue` with a test date) and run the
  schedule manually.
- Verify a second run does not duplicate the reminder row.

## 6. Operations

- Weekly Lightsail snapshot; export Convex data and `pg_dump` n8n Postgres.
- CloudWatch agent or UptimeRobot for availability; structured logs, `/api/health`,
  and the admin automation log for failures. Add Sentry/Datadog only if you adopt
  and configure them.
- Rotate webhook secrets with a key-id dual-accept window.
- Patch the host monthly; `docker compose pull` for image updates.
- Rollback: deploy the previous image tag and `docker compose up -d`. The demo
  keeps the pre-production image as `localhost/lendloop:prod-devclerk` on the host
  and a `600` `.env` backup in `/opt/lendloop/`.

## Optional local AWS emulation

The local `aws-emulator` checkout under `Proyects/GITHUB` is available; only a
`.git` directory), so it was not used. `floci-local`/LocalStack can emulate some
AWS APIs, but **Lightsail is not emulated**; use real AWS credits for the
deployment and keep the IaC as the source of truth.
