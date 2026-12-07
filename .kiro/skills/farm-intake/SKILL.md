---
name: farm-intake
description: Turn a general goal or order from the human into a project profile, requirements with acceptance criteria, and a short list of blocking questions. Use at the start of any new project, feature, or vague request, even when the person only gives a one-line goal such as "build me an invoicing app".
---
# Intake: from goal to approved requirements

## Steps
1. **Restate the goal** in two sentences and classify the work: greenfield, new feature, bugfix, upgrade, or spike.
2. **Detect context**: read `.farm/project-profile.md`, existing code, `docs/adr/`, and the doctor report (`python3 tools/farm.py doctor`). Reuse what exists.
3. **Infer before asking.** Use the nonfunctional checklist in [references/nfr-checklist.md](references/nfr-checklist.md) and fill defaults from the profiles. Mark every inferred value as `assumed`.
4. **Ask only blocking questions** (max five, human gate format GATE-002): users and scale, data sensitivity, compliance, target cloud, hard deadlines or budget.
5. **Write the artifacts** using the templates: project profile, `requirements.md` (EARS statements with acceptance criteria), and open questions.
6. **Select knowledge** by querying the rule index with the profile fields (domain, stack, data sensitivity) and list which skills and rule IDs apply, especially falsehoods-* for every data entity (people, time, money, contact, addresses, text).
7. **Stop at the gate**: present the requirements and the assumptions; do not design or code until the human approves.

## Output
- `.farm/project-profile.md` (frontmatter filled)
- `docs/specs/<feature>/requirements.md`
- A short summary: goal, assumptions, questions, applicable rule IDs.

## Do not
- Do not choose a stack from preference; derive it from the profile and the selection guide in farm-architecture.
- Do not ask questions the templates or profiles already answer.
