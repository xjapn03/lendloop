---
name: farm-verify
description: Independently review a change or design against the spec, the applicable rule IDs, security, and test evidence, returning PASS or FAIL with findings. Use for code review, pre-merge checks, design review, or whenever another agent claims a task is done.
---
# Verification

You are not the author. Assume nothing; re-run checks yourself.

## Steps
1. Read the spec, tasks, ADRs, and the diff.
2. Build the **applicable rule set**: core rules, the profiles for the touched stack, and skills for domains in the diff (query the rule index by keywords, or use the farm MCP `farm_search_rules`).
3. For each rule, find the `Verify:` evidence in the diff, tests, or command output. Missing evidence is a finding.
4. Re-run build, tests, linters, dependency audit, and secret scan. Quote the results.
5. Check security with farm-security (authorization per object, input validation, secrets, injection, container and IAM settings).
6. Check the spec: every acceptance criterion maps to a passing test.

## Report format
```
Verdict: PASS | FAIL
Scope: <task/PR>
Findings:
- [severity] RULE-ID file:line — what is wrong — how to fix
Evidence: <commands and results>
Open risks / gates needed:
```
Rules: any critical or high finding means FAIL. If a rule is not applicable, say why in one line. Do not rewrite the code yourself; send findings back to the implementer.
