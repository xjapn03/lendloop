# Runbook

## Health

```bash
curl -fsS https://$APP_DOMAIN/api/health
curl -fsS https://$N8N_DOMAIN/healthz
docker compose -f /opt/lendloop/compose.yaml ps
docker compose -f /opt/lendloop/compose.yaml logs --tail=200 app
```

## n8n webhook returns 401

1. Confirm n8n `LENDLOOP_INBOUND_SECRET` matches Convex `CONVEX_TO_N8N_SECRET`
   (or the `X-LendLoop-Key-Id` is present in `LENDLOOP_INBOUND_SECRETS`).
2. Check the host clock (`timedatectl`); the timestamp window is 300 seconds.
3. Confirm the Webhook node has **Raw Body** enabled so the HMAC covers the exact
   bytes, and that `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`.
4. Re-run `LENDLOOP_SECRET=... node scripts/sign-webhook.mjs` against the same
   URL.

## Reminder duplicates

1. Query `reminders` by `reminderKey` in the Convex dashboard.
2. `completeReminder` is a no-op after `sent`; a duplicate usually means two
   different dates or a changed `reminderKey`.
3. Check n8n Executions for retries and the Convex `automationEvents` attempts.

## Notification stuck in `processing`

1. In the admin **Automation** panel (or the Convex dashboard), inspect
   `automationEvents` for `processing`, `leaseUntil`, and `updatedAt`.
2. The `reap stale notification leases` cron runs every five minutes. An expired
   lease becomes `failed` with `lastError = lease_expired` and is retried while
   attempts are below 5.
3. Check n8n Executions for the same `eventId`. If the email was delivered but
   the result write failed, the retry can duplicate it; verify with the recipient
   before intervening.
4. After fixing the cause, a manual retry is safe: the event key and lease fence
   prevent a stale worker from winning.

## Automation alerts

- Convex posts to `DISCORD_ALERT_WEBHOOK_URL` on skipped configuration, exhausted
  attempts, and expired leases.
- The n8n error workflow posts to Discord and email in parallel. If SES is down,
  the Discord message still arrives.
- The admin **Automation** banner summarizes failed events, stale leases, failed
  reminders, and the last error. If it says “Discord alerts are not configured”,
  set the Convex env var and redeploy the Convex functions.

## n8n credentials unreadable

The `N8N_ENCRYPTION_KEY` changed or was lost. Restore the key from the secret
store and restart. If it is unrecoverable, recreate credentials and re-import the
workflows; do not delete the Postgres volume first.

## Rotate webhook secrets

1. Generate a new secret and choose a new key id (for example `v2`).
2. Update n8n `LENDLOOP_INBOUND_SECRET` / `LENDLOOP_INBOUND_SECRETS` and
   `LENDLOOP_OUTBOUND_SECRET` (or the outbound key id) and restart n8n.
3. Convex: set `CONVEX_TO_N8N_SECRET` to the new inbound value and add the new
   outbound value to `N8N_TO_CONVEX_SECRETS` while keeping the old key:
   `{"v2":"<new>","v1":"<old>"}`.
4. Update the outbound `X-LendLoop-Key-Id` header in the workflows to `v2`
   (`LENDLOOP_OUTBOUND_KEY_ID`) and re-import them.
5. Remove the old key from `N8N_TO_CONVEX_SECRETS` (and the n8n inbound map)
   after in-flight requests drain. Inbound rotation is atomic: update the n8n
   env and Convex env together.

## Rollback

```bash
cd /opt/lendloop
APP_IMAGE=ghcr.io/xjapn03/lendloop:<previous-tag> docker compose -f compose.yaml up -d
```

Convex code rollback: deploy the previous commit with `npx convex deploy` from that
commit. Convex schema changes should be additive; avoid destructive migrations.

## Restore

- Lightsail: restore the latest snapshot to a new instance and reattach the static
  IP.
- n8n: restore the Postgres volume/backup and the same `N8N_ENCRYPTION_KEY`.
- Convex: import the latest export into a new deployment, then update env/URLs.

## Incident notes

Record timeline, impact, detection, root cause, and follow-up action. Treat any
secret exposure as a rotation incident, not just a code fix.
