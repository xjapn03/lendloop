---
name: farm-architecture
description: Choose architecture and stack from approved requirements, document the decision as an ADR with C4 diagrams, and plan scalability. Use after intake and before implementation, when comparing frameworks, monolith vs microservices, serverless vs containers, AWS vs Azure, or when asked how to scale a system.
---
# Architecture and stack selection

## Steps
1. Read requirements, the project profile, and applicable profiles (`profiles/*`). Query the rule index for applicable rule IDs.
2. Pick a **style** with [references/stack-selection.md](references/stack-selection.md). Default: modular monolith with clear module boundaries; justify any distribution.
3. Pick the **stack** from the decision tables (language/framework, datastore, messaging, frontend, cloud). Verify versions with farm-version-check.
4. Draw **C4** context and container views as Mermaid in `docs/architecture/`.
5. Plan **scalability and resilience** from [references/scalability.md](references/scalability.md): only the levers the requirements justify.
6. Write an **ADR** (`templates/adr.md`) per significant decision: context, options (at least two), decision, consequences, rollback.
7. Produce `design.md` and `tasks.md`: small tasks, each with acceptance checks and the rule IDs it must satisfy.
8. **Gate**: new cloud resources, cost, new datastore, or auth model need human approval before tasks start.

## Output
`design.md`, `tasks.md`, ADRs, diagrams, and a list of rule IDs the verifier will check.

## Do not
- Do not add microservices, Kubernetes, event sourcing, or CQRS without a measured or stated requirement.
- Do not skip the cost estimate when choosing cloud services.
