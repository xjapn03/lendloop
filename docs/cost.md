# Cost estimate — LendLoop demo

- Date: 2026-12-07
- Currency: USD
- Horizon: monthly, one region (`us-east-2`)
- Assumption: <1,000 monthly active users, <10k automation executions/month, demo data

## Monthly

| Component | Unit | Quantity | Unit price | Monthly |
|---|---|---:|---:|---:|
| Lightsail `small_2_0` (2 GB, 1 vCPU, 60 GB SSD, 3 TB transfer) | instance | 1 | ~$12 | ~$12 |
| Lightsail static IP | attached | 1 | $0 | $0 |
| Lightsail snapshot (20 GB used) | GB-month | 20 | ~$0.05 | ~$1 |
| Route 53 hosted zone (optional) | zone | 1 | $0.50 | $0.50 |
| Domain (optional, amortized) | year | 1 | ~$12/yr | ~$1 |
| Convex | free/dev tier | 1 | $0 | $0 |
| Clerk | free tier | 1 | $0 | $0 |
| n8n self-hosted | container | 1 | $0 license | $0 |
| SMTP (Resend/Brevo free tier) | email | <3k | $0 | $0 |
| Sentry / UptimeRobot | free tier | 1 | $0 | $0 |
| **Total** | | | | **~$14–15** |

Add a buffer; set an AWS Budget alert at **$20/month**. AWS Builder credits can
cover eligible usage while they last; confirm the credit terms in the account
before assuming Lightsail is covered.

## What can multiply cost

- Leaving an ALB, NAT Gateway, or RDS running (not used here).
- Snapshot sprawl and forgotten test instances.
- Egress beyond the Lightsail allowance (unlikely for this app).
- Upgrading to Convex/Clerk paid tiers or n8n Cloud.
- Unbounded n8n execution history (pruned at 168 hours in compose).

## Cheaper alternatives

- Run n8n and Next.js locally for the demo and deploy only a static preview:
  $0, but loses the AWS deployment signal.
- Use n8n Cloud free trial instead of self-hosting: less ops, more vendor lock-in.
- Use a 1 GB Lightsail instance: ~$7/month, but Next.js + n8n + Postgres can OOM;
  not recommended without tuning.
