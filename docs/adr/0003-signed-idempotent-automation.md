# ADR 0003 — Signed, idempotent n8n integration

- Status: accepted; updated 2026-12-08 (leases and Header Auth credentials)
- Date: 2026-12-07

## Context

Convex and n8n are separate trust domains. Webhooks are public HTTP endpoints;
retries are expected; duplicate reminders or duplicate notifications are visible
product failures. Secrets must not be exported with workflow JSON.

## Options

1. **HMAC-SHA256 both directions + idempotency keys + timestamp window** (chosen).
2. Static bearer token only. Simpler, but the token leaks in logs and gives no body
   integrity.
3. mTLS or a private VPC link. Strong, but too heavy for a single-host take-home.

## Decision

- Canonical string: `timestamp.method.path.sha256(rawBody)`. `path` includes the
  query string.
- Header `X-LendLoop-Signature: sha256=<hex>` and `X-LendLoop-Timestamp` (Unix
  seconds). Reject outside a 300-second window.
- Two separate secrets: `CONVEX_TO_N8N_SECRET` / `LENDLOOP_INBOUND_SECRET` and
  `N8N_TO_CONVEX_SECRET` / `LENDLOOP_OUTBOUND_SECRET`.
- Convex action posts the request event with `X-LendLoop-Idempotency-Key`.
- Reminders use `reminderKey = ${loanId}:${date}`. `prepareOverdue` inserts a
  pending reminder once; `completeReminder` is a no-op if already sent.
- Convex action retries with backoff up to three attempts. n8n nodes use
  `Retry on Fail`; failures go to the error workflow and the activity log.
- The request workflow uses the raw body option so JSON parsing cannot change the
  signed bytes.
- n8n reads secrets from environment variables; SMTP is a named credential. The
  exported JSON contains placeholders only.

## Consequences

- Positive: body integrity, replay resistance, safe retries, and a clear audit
  trail.
- Negative: clock skew and raw-body handling are operational concerns; document
  NTP and the tunnel/public URL requirement.
- Rollback: rotate to a new secret version; keep accepting the previous secret for
  one deployment window, then remove it.

## Update — 2026-12-08: leases and delivery fencing

The original claim treated `processing` as terminal. If n8n claimed an event and
then died before sending, every later attempt saw `processing`, responded `200`,
and Convex marked the event `sent`: a silent loss. The same happened when the
claim response was lost and the claim node retried.

`claimNotification` now accepts a `deliveryId` (the n8n execution id), stores
`leaseToken` and `leaseUntil` (120 seconds) on the event, and:

- treats the same `deliveryId` as an idempotent retry of the current worker;
- rejects a different delivery while the lease is live;
- re-claims an expired lease, incrementing attempts;
- fails the event after `MAX_NOTIFICATION_ATTEMPTS` (5).

Results include the lease token; a result from a stale lease is ignored. A
five-minute Convex cron (`reapStaleNotifications`) marks expired processing
events `failed` with `lastError = lease_expired` and retries them while attempts
remain. The webhook response now carries `{status: sent|processing|failed}`, and
Convex no longer marks an event `sent` merely because the HTTP call returned
200.

Trade-off: notifications are **at-least-once**. A crash after SES accepted the
email but before n8n recorded the result can produce a rare duplicate; the
attempt and the `lease_expired`/failure are visible in the admin Automation panel.
This is preferred over silent loss.

## Update — 2026-12-08: n8n credentials instead of env HMAC

n8n Code nodes cannot read n8n credentials by design, so the original design kept
the HMAC secrets in `$env`. To meet the "n8n credentials" requirement, the
transport is now:

- **Convex → n8n:** the Webhook node uses the **Header Auth** credential
  `LendLoop inbound secret` (header `X-LendLoop-Secret`). Convex sends the same
  value from `CONVEX_TO_N8N_SECRET`, plus `X-LendLoop-Timestamp` and
  `X-LendLoop-Body-SHA256`; a Code node verifies the timestamp and body hash
  without reading a secret.
- **n8n → Convex:** every HTTP Request node uses the **Header Auth** credential
  `LendLoop outbound secret` (header `X-LendLoop-Secret`) and sends
  `X-LendLoop-Timestamp`, `X-LendLoop-Body-SHA256`, and `X-LendLoop-Key-Id`.
  Convex compares the secret in constant time, checks the 300-second window and
  body hash, and selects the secret by key id from `N8N_TO_CONVEX_SECRETS`
  (for example `{"v2":"...","v1":"..."}`) or the single local
  `N8N_TO_CONVEX_SECRET`.
- `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`; non-secret URLs, emails, and the timezone
  are embedded by `npm run workflows:generate` or n8n config, not node env.

Trade-off: a Header Auth credential is a static bearer secret over TLS rather
than an HMAC over the body. The timestamp window limits replay and the body hash
detects corruption/tampering; the secret must still be rotated. The key-id map
provides a dual-accept rotation window in the n8n → Convex direction.
