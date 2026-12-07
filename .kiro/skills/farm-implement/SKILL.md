---
name: farm-implement
description: Implement approved tasks one at a time with tests, applying the active stack profiles and rule IDs, and report with evidence. Use whenever writing or modifying production code, fixing a bug, or refactoring in any Java, .NET, Node, Angular, or React project.
---
# Implementation loop

## Before coding
1. Read the task, `design.md`, `.farm/project-profile.md`, and the profiles for the files you will touch.
2. Query the rule index for rule IDs relevant to the task (domain words such as "money", "time zone", "email"). Plan tests for each applicable falsehood rule.
3. Check the working tree is clean and you are on a task branch.

## Loop (one task at a time)
1. Write or extend a failing test that captures the acceptance criterion.
2. Implement the smallest change that passes.
3. Run formatter, linter, type checks, and the relevant tests using the project's own commands. Read the output.
4. Refactor with tests green (CC-* rules).
5. Commit with a conventional message referencing the task.

## Hand-off report (to the verifier)
- Task and acceptance criteria.
- Commands run and their results (quote them).
- Rule IDs applied and where each is tested.
- Assumptions made and any deviation (with ADR link).
- Risks, and anything that needs a human gate.

## Stop conditions
Stop and ask (GATE-002 format) when a gate action is needed, the spec is contradictory, or three attempts at the same failing step have not converged. Do not weaken tests or checks to get green.
