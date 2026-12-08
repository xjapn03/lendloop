# What I would change for production

The take-home optimizes for a clear, secure demo at low cost. Production would
change the following, in priority order.

## Reliability

- Move off the single Lightsail host: ALB + ECS Fargate (or App Runner) across two
  AZs, with health checks and autoscaling.
- Replace the single n8n container with **queue mode** (Redis + workers) and a
  durable queue/DLQ for notifications. Keep the same webhook auth/idempotency contracts.
- Add a real outbox or event table in Convex with a dispatcher, so a Convex action
  failure cannot lose an event. The current action retries three times and exposes
  failures, which is adequate for the demo.
- Backup and restore tests: Convex export, n8n Postgres, snapshots; document RPO/RTO.

## Security

- AWS accounts per environment, IAM Identity Center for humans, OIDC for CI, no
  long-lived SSH keys; SSM Session Manager instead of port 22.
- Secrets Manager/SSM with rotation; KMS encryption; no secrets in env files on disk.
- WAF/CloudFront in front of the app; rate limits on webhooks and auth endpoints.
- CSP with nonces, Trusted Types where feasible, dependency pinning by digest, image
  signing (cosign), SBOM, and automated image scanning.
- Per-IP and per-user rate limits for requests and webhook calls.
- Keep the key-id rotation window for webhook secrets (`N8N_TO_CONVEX_SECRETS`).
- Periodic access review for admin/trusted-lender grants.

## Data and privacy

- Define retention for `auditLogs`, `automationEvents`, and reminders; add export
  and deletion workflows.
- If the product ever handles health data, add PHI minimization, BAA-covered
  vendors, immutable audit storage, break-glass access, and a formal HIPAA risk
  analysis. Do not reuse this demo’s data model for PHI.
- Consider data residency: Convex Cloud is not in the AWS account. If residency is
  required, self-host Convex or replace it with RDS/DynamoDB + Lambda/ECS.

## Product and operations

- Organization/team tenancy, notifications preferences, and a messaging thread.
- Deposit/insurance workflows only with payments and legal review.
- Structured logs with trace IDs, Sentry + Datadog/CloudWatch dashboards, SLOs, and
  alert routing.
- Load test the public board and the daily reminder fan-out.
- Blue/green or canary deploys with automatic rollback.
- Migrate n8n credentials to a managed secret store and version workflows in CI.
