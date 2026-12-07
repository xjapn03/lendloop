# Runbook

## Health

```bash
curl -fsS https://$APP_DOMAIN/api/health
curl -fsS https://$N8N_DOMAIN/healthz
docker compose -f /opt/lendloop/compose.yaml ps
docker compose -f /opt/lendloop/compose.yaml logs --tail=200 app
```

## n8n webhook returns 401

1. Confirm both sides use the same secret (`LENDLOOP_INBOUND_SECRET` ↔
   `CONVEX_TO_N8N_SECRET`).
2. Check the host clock (`timedatectl`); the window is 300 seconds.
3. Confirm the Webhook node has **Raw Body** enabled.
4. Re-run `node scripts/sign-webhook.mjs` against the same URL.

## Reminder duplicates

1. Query `reminders` by `reminderKey` in the Convex dashboard.
2. `completeReminder` is a no-op after `sent`; a duplicate usually means two
   different dates or a changed `reminderKey`.
3. Check n8n Executions for retries and the Convex `automationEvents` attempts.

## n8n credentials unreadable

The `N8N_ENCRYPTION_KEY` changed or was lost. Restore the key from the secret
store and restart. If it is unrecoverable, recreate credentials and re-import the
workflows; do not delete the Postgres volume first.

## Rotate HMAC secrets

1. Generate a new secret.
2. Update n8n env and Convex env.
3. Restart n8n and deploy/restart the app.
4. Keep the old secret accepted for one deployment window only if you implement
   dual acceptance; otherwise expect in-flight requests to fail and be retried.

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
