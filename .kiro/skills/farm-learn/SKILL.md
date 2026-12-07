---
name: farm-learn
description: Capture lessons, pitfalls, new rules, missing skills, and newly seen tools as proposals in the inbox so the Software Farm grows without uncontrolled edits. Use at the end of every task, after any bug or incident, when a rule was missing or wrong, or when you notice an installed or useful MCP server, library, or practice that is not documented.
---
# Learning loop

Knowledge changes only through reviewed proposals. Agents propose; humans approve; CI validates.

## When to propose
- A bug or incident revealed a real-world assumption that was false (candidate falsehood rule).
- A rule was ambiguous, wrong, or impossible to verify.
- You repeated the same fix in more than one task.
- A version, lifecycle date, or best practice changed (candidate profile update).
- You detected an MCP server or tool in use that the catalog does not list.

## How
1. Search first: `python3 tools/farm.py query "<keywords>"`, `python3 tools/farm.py context "<task>"`, or the MCP tools `farm_search_rules`/`farm_context`. Do not duplicate existing rules.
2. Create the proposal: `python3 tools/farm.py propose --kind rule --title "<short title>" --body "<text>"` or the MCP tool `farm_propose_lesson`. Use `templates/lesson-proposal.md` as structure.
3. A proposal must contain: the pitfall, evidence (what happened, links), the proposed rule in the standard format (`## ID [severity] Title`, `**Rule:**`, `**Why:**`, `**Verify:**`), the test case, and the target file.
4. `propose` deduplicates against active rules and existing candidates, and reports rule ID collisions with a suggested next ID. If it returns a duplicate, reference the existing rule/candidate instead of creating a new one.
5. Do not edit `core/`, `profiles/`, or `skills/` directly. A human reviews the inbox with `python3 tools/farm.py inbox` and resolves with `resolve --status accepted|rejected --reviewed-by <name> --reason <why> --yes`. Accepted lessons move to `knowledge/lessons/`; the human then runs `promote <file>` to review the patch and `promote <file> --write --yes` to apply it before committing.
6. CI runs lint, index, and tests; `lint` checks the lifecycle and duplicate rule text.

## Retrospective (end of each delivery workflow)
List: what slowed us, what the verifier caught repeatedly, which rule IDs were missing. File one proposal per lesson (maximum three per task).
