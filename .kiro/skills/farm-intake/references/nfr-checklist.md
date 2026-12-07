# Nonfunctional requirements checklist

Fill each item with a value, `assumed` plus the assumption, or `unknown` plus the question.

## Contents
- Users and load
- Data
- Availability and recovery
- Security and compliance
- Operations and cost
- Delivery constraints

## Users and load
- Who are the users (internal, public, B2B) and how many (now, in 12 months)?
- Peak concurrency and request rate; latency target (p95).
- Locales, languages, currencies, time zones.

## Data
- Entities with personal or financial data; data classification (public, internal, personal, sensitive).
- Retention and deletion obligations; backups.
- Data volume and growth; read/write ratio.

## Availability and recovery
- Availability target and acceptable downtime window.
- RPO and RTO.
- Single region or multi-region.

## Security and compliance
- Authentication method (SSO, social, passwordless), authorization model (roles, tenants, objects).
- Regulations (for Colombia: Habeas Data, Ley 1581 de 2012; also GDPR or PCI DSS if applicable).
- Audit logging needs.

## Operations and cost
- Target cloud (AWS, Azure, on-premise) and budget ceiling per month.
- Who operates it; on-call expectations.
- Observability needs.

## Delivery constraints
- Deadline, team skills, existing systems to integrate, mandatory technologies.
- Environments (dev, staging, production) and release cadence.
