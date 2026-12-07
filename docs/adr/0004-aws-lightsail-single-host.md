# ADR 0004 — AWS Lightsail single host for the demo

- Status: accepted
- Date: 2026-12-07

## Context

The assignment asks for an AWS deployment and values cost awareness. The app is a
small demo with bursty traffic, one region, and no compliance requirement for
production scale. Convex handles the application database; AWS hosts the Next.js
runtime and the self-hosted n8n instance.

## Options

| Option | Approx. monthly cost | Trade-off |
|---|---:|---|
| **Lightsail 2 GB + Caddy** | **$12–15** | One host, fixed price, includes transfer; no horizontal scaling |
| App Runner + Lightsail | $25–40 | Managed Next runtime, two services, more cost |
| ECS Fargate + ALB + RDS | $50+ | Production shape, dominated by ALB/RDS for a demo |
| Lambda + OpenNext/SST + n8n host | $10–30 | More moving parts; n8n still needs a host |

## Decision

Use one Lightsail `small_2_0` instance (2 GB) with Ubuntu 24.04, Docker Compose,
Caddy, Next.js standalone, n8n, and Postgres for n8n. Terraform creates the
instance, static IP, firewall, and optional Route 53 records. GitHub Actions
builds the app image, pushes to GHCR, and deploys over SSH. Secrets are written to
`/opt/lendloop/.env` at deploy time, never to Terraform state.

## Consequences

- Positive: predictable cost, TLS via Caddy, one place to inspect logs, easy to
  tear down. AWS Builder credits can cover the demo while they last.
- Negative: single point of failure, no autoscaling, host-level patching. Add swap
  and a weekly snapshot.
- Production path: separate accounts, ALB/WAF/CloudFront, multi-AZ, RDS, Secrets
  Manager/SSM, OIDC instead of SSH keys, n8n queue mode with Redis/workers, and
  tested backups.
- Rollback: keep the previous image tag; `docker compose up -d` with that tag.
