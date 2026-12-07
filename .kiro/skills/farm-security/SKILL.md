---
name: farm-security
description: Threat-model and review a feature or service for security covering authentication, authorization, input handling, secrets, dependencies, containers, cloud identity, and LLM-specific risks. Use for any change touching auth, personal or financial data, external input, file uploads, APIs, infrastructure, or AI features.
---
# Security review

## Steps
1. **Model the threats** with a light STRIDE pass using `templates/threat-model.md`: assets, actors, entry points, trust boundaries.
2. **Check the baseline** (SEC-001 to SEC-010) and the stack profile's security rules.
3. **Go through** [references/owasp-checklist.md](references/owasp-checklist.md) for the relevant categories.
4. **Dependencies**: run the stack's audit command; check lockfile changes for unexpected packages; apply the 14-day age preference in SEC-005.
5. **Secrets**: run a scanner (for example gitleaks) over the diff; check `.env`, CI variables, and container layers.
6. **Infrastructure**: IAM or RBAC scope, public exposure, encryption, logging.
7. **LLM features**: prompt injection tests, tool allowlist, human approval for side effects, output handling, cost bounds.
8. **Report** findings with severity, rule ID, evidence, fix, and a retest command. Escalate critical findings to the human immediately.

## Privacy note for Colombia
Personal data handling falls under Ley 1581 de 2012 (Habeas Data). Ask the human to confirm legal obligations; do not give legal conclusions.
