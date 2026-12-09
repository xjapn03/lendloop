# Threat model — LendLoop

## Assets

- Tool listings and loan history (low sensitivity, but personal).
- Display names and verified email addresses used for notifications.
- Role and trusted-lender state.
- Webhook secrets, Clerk secret key, n8n encryption key, SMTP credentials.
- Availability and integrity of the automation flows.

## Actors

- Anonymous visitor (public board only).
- Signed-in neighbor (lender or borrower).
- Administrator.
- External attacker (credential stuffing, forged webhooks, IDOR).
- n8n as a semi-trusted automation service.
- Operator/CI with deployment access.

## Entry points and trust boundaries

- Browser → Next.js (Clerk session; untrusted input).
- Browser → Convex (Clerk JWT; public functions directly reachable).
- Convex action → n8n webhook (public HTTPS; HMAC-SHA256 + timestamp window).
- n8n → Convex HTTP actions (public HTTPS; HMAC-SHA256 + key-id rotation).
- CI → Lightsail over SSH (deploy key).
- n8n → SMTP provider (credential).

## Threats (STRIDE-lite)

| Threat | Category | Likelihood | Impact | Control | Test |
|---|---|---|---|---|---|
| User edits another user’s tool | Elevation / Tampering | High | High | `assertToolOwner` in Convex; negative tests | `convex/tests/rbac.test.ts` |
| User approves a request on someone else’s tool | Elevation | High | High | Owner check in `approve`/`decline` | RBAC test |
| User sets own role or trusted flag | Elevation | Medium | High | Client cannot submit role; admin-only mutation | RBAC test |
| IDOR on request activity | Information disclosure | Medium | Medium | Participant/admin check in `activity` | Code review + test |
| Forged Convex → n8n webhook | Spoofing | High | Medium | Shared-secret HMAC-SHA256, timestamp window, constant-time compare | `tests/webhookAuth.test.ts`, n8n test script |
| Forged n8n → Convex reminder write | Spoofing | High | High | Separate shared-secret HMAC-SHA256, timestamp window, key-id map | Webhook auth test + HTTP action review |
| Replay of a valid webhook | Replay | Medium | Medium | 300s window, HMAC over timestamp + body, event/reminder idempotency keys | Webhook auth + automation test |
| Duplicate reminder emails on retry | DoS / nuisance | High | Medium | `reminderKey` unique-per-date, `completeReminder` no-op | `convex/tests/automation.test.ts` |
| Overlapping approved loans | Integrity | Medium | Medium | Re-check overlap inside `approve` | RBAC test |
| Secrets leaked in workflow JSON | Information disclosure | Medium | High | Env/credentials, placeholders, `workflows:check`, gitleaks | CI |
| PII in logs or public page | Information disclosure | Medium | High | Query projection, minimal payload, safe logging | Code review |
| Brute force / credential stuffing | Spoofing | Medium | Medium | Clerk controls, rate limits, strong password/OAuth | Clerk configuration |
| Host compromise | Elevation | Low | High | Minimal ports, SSH CIDR, fail2ban, patched host, non-root containers | Runbook |
| n8n encryption key loss | Availability | Low | High | Back up `N8N_ENCRYPTION_KEY`; documented restore | Runbook |
| Admin removal abused | Repudiation | Medium | Medium | `auditLogs` for admin actions | Admin UI + query |
| Overload / cost abuse | DoS | Low | Medium | Lightsail limits, n8n execution pruning, AWS budget alert | Cost doc |

## Residual risks

- Single-host deployment has no HA; acceptable for the take-home, documented in
  the production note.
- Convex Cloud is a third-party dependency outside AWS.
- n8n static data is not used for deduplication; delivery is at-least-once at the
  workflow level, while Convex write-backs and reminder rows are idempotent.
- The demo does not implement per-IP rate limiting on the public webhook. HMAC
  verification and body-size limits reduce abuse; production should add edge
  rate limits/WAF.
- No legal compliance claim is made. LendLoop does not process PHI.
