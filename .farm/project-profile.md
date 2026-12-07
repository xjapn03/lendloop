---
name: project-profile
description: Project-level facts that select rules, skills, and defaults for all agents.
project: lendloop
goal: A neighborhood tool-lending board with role-based access and automated n8n notifications/reminders.
architecture: modular-monolith
language: en
cloud: aws
backend: convex
frontend: nextjs
database: convex
data_sensitivity: low
compliance: [owasp]
locales: [en]
scale: small
budget: 20-usd-month
container_engine: podman
mcp_allowed: [farm, context7]
status: approved
---
# Project profile

- **Stack profiles to load:** react-next, cloud-aws, containers.
- **Human contacts and decisions owner:** Juan (applicant); reviewer at Fluence International.
- **Environments:** local (anonymous Convex + local n8n + Mailpit), production (Convex Cloud + Lightsail + Caddy + self-hosted n8n).
- **Constraints:** Next.js App Router, Clerk, Convex, n8n, TypeScript; public GitHub repository; low AWS cost; no healthcare data.
- **Data:** tool listings, display names, verified email addresses for notifications, loan dates, audit/automation events. No PHI, addresses, phone numbers, or payment data.
- **Security gates:** auth/authorization and HMAC are GATE-001 items; cloud apply requires explicit approval.
