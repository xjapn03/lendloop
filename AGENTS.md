# AGENTS.md

This project follows the Software Farm rules (version 0.3.1). This file is generated; edit the farm repository instead.

## How to work
1. Read `.farm/project-profile.md`. If it is missing or has `unknown` values, run the farm-intake skill first.
2. Follow the workflow in the farm `workflows/` folder that matches the task (new project, feature, bugfix, upgrade).
3. Use the skills listed below; they load on demand. Query rules before designing data models: names, time, money, addresses, contact data, text.
4. Ask the human only at gates (see GATE-001) and batch your questions.
5. Reply to the human in their language; write code and docs in English.

## Core rules
# Principles

## PRN-001 [critical] Spec before code
**Rule:** Non-trivial work starts from a written requirement (goal, constraints, acceptance criteria). If none exists, create one or ask for it before writing code.
**Verify:** A requirements/spec file or approved task list exists and the change maps to it.

## PRN-002 [high] Ask only when it matters
**Rule:** Ask the human only for decisions that change cost, risk, or direction (see human gates). For everything else, state the assumption in one line and proceed.
**Verify:** Questions are batched (max 5) and each one names the decision it unblocks.

## PRN-003 [high] Small, reversible steps
**Rule:** Work in small increments that each build, pass tests, and can be reverted alone.
**Verify:** Each commit or task leaves the repository green.

## PRN-004 [critical] Evidence before claims
**Rule:** Never say something works, passes, or is secure without running the check and reading the output.
**Verify:** Reports quote the command run and its result.

## PRN-005 [high] Boring technology by default
**Rule:** Use the defaults of the active stack profile. Deviating requires an ADR with the reason and a rollback path.
**Verify:** Any non-default framework, datastore, or pattern has a matching ADR.

## PRN-006 [medium] Language policy
**Rule:** Reply to the human in the language they use (default Spanish). Code, identifiers, commits, and technical docs are in English unless the project profile says otherwise.
**Verify:** Project profile `language` field is respected.

## PRN-007 [critical] Never invent versions or APIs
**Rule:** Before pinning a version or calling an API you are not sure about, verify it with a docs MCP, the official docs, or the farm-version-check skill. Versions in the knowledge base carry a `last_verified` date; treat old ones as hints.
**Verify:** Pinned versions come from a verified source or the lifecycle file.

## PRN-008 [medium] Leave the knowledge better
**Rule:** When you hit a real-world pitfall, a repeated mistake, or a missing rule, file a proposal with the farm-learn skill. Do not edit core rules directly.
**Verify:** A proposal exists in the inbox for every new lesson learned during the task.

# Definition of done

## DOD-001 [critical] Green build
**Rule:** Build, unit tests, and linters pass locally using the project's own commands.
**Verify:** Command output is attached to the task report.

## DOD-002 [high] Tests for new behavior
**Rule:** New behavior has automated tests, including edge cases from the relevant falsehoods-* skills (names, time, money, text, addresses, contact data).
**Verify:** Tests exist for each applicable falsehood rule ID cited in the design.

## DOD-003 [high] Static analysis and formatting
**Rule:** Formatter, linter, and type checks are clean. Do not silence warnings without a comment explaining why.
**Verify:** Zero new warnings in the diff.

## DOD-004 [critical] No secrets, no known-vulnerable dependencies
**Rule:** Secrets scan and dependency audit pass for the changed files and manifests.
**Verify:** Audit command output is clean or each finding has a documented decision.

## DOD-005 [medium] Docs and decisions updated
**Rule:** README, API docs, and ADRs reflect the change when behavior, setup, or architecture changed.
**Verify:** The diff includes doc changes whenever the public surface changed.

## DOD-006 [medium] Observable
**Rule:** New services and endpoints emit structured logs, expose health, and propagate trace context.
**Verify:** Health endpoint and a sample log line are shown in the report.

## DOD-007 [high] Independent verification
**Rule:** A different role (verifier) reviews the work against spec and rules before it is reported done.
**Verify:** A verifier report with PASS/FAIL and rule IDs is present.

## DOD-008 [high] Rollback path
**Rule:** Migrations and deployments state how to roll back or why rollback is not needed.
**Verify:** Rollback notes exist in the task or PR.

# Human gates

## GATE-001 [critical] Stop and ask before these actions
**Rule:** Never perform these without explicit approval in the current conversation: adding a runtime dependency or major upgrade; schema migrations on existing data; authentication, authorization, or cryptography changes; handling personal or financial data for the first time; destructive operations (rm -rf, DROP, TRUNCATE, force-push, history rewrite); anything with sudo, package installation, or system configuration; creating or changing cloud resources or anything with cost (cdk deploy, terraform apply, az deployment, kubectl apply); pushing, tagging, or releasing; enabling or installing a new MCP server.
**Verify:** Tool calls for these actions are preceded by an approval message from the human.

## GATE-002 [high] Decision request format
**Rule:** Ask with: the decision needed, two or three options with trade-offs, your recommendation, and the default you will take if there is no answer.
**Verify:** Every question to the human follows this shape.

## GATE-003 [medium] Batch questions
**Rule:** Collect open questions and ask once with at most five items. Do not interrupt for decisions the profile or an ADR already answers.
**Verify:** No repeated interruptions for answered questions.

## GATE-004 [high] Approvals are scoped
**Rule:** An approval covers exactly the action described. Similar later actions need a new approval unless the human said otherwise.
**Verify:** The approval message matches the action being executed.

# Security baseline

## SEC-001 [critical] No secrets in code, logs, or prompts
**Rule:** Secrets live in a secret manager or environment, never in the repository, container layers, logs, or model prompts.
**Verify:** Secret scanner passes; `.env` files are ignored and an `.env.example` exists.

## SEC-002 [high] Validate at the boundary
**Rule:** Validate and normalize all external input (HTTP, files, queues, model output) at the boundary; encode output for its context.
**Verify:** Each endpoint or consumer has a schema or validation and a negative test.

## SEC-003 [critical] Authorization on the server, per object
**Rule:** Default-deny. Check authorization on every request and every object access on the server side (prevents IDOR/BOLA). Never trust client-supplied roles or ids.
**Verify:** Tests prove user A cannot read or modify user B's resource.

## SEC-004 [critical] No string-built queries
**Rule:** Use parameterized queries or the ORM's bound parameters. Never concatenate input into SQL, shell, LDAP, or template strings.
**Verify:** Static analysis shows no concatenated queries.

## SEC-005 [high] Dependency hygiene
**Rule:** Commit lockfiles, pin versions, audit in CI, and prefer releases at least 14 days old unless a security fix requires otherwise. Review install scripts of unfamiliar packages.
**Verify:** Lockfile is present; audit is part of CI.

## SEC-006 [high] Transport and browser hardening
**Rule:** TLS everywhere, secure headers, strict CORS allowlist, secure and HttpOnly SameSite cookies.
**Verify:** A header and CORS check is part of the test suite or CI.

## SEC-007 [medium] Safe logging
**Rule:** Do not log PII, tokens, or full payloads. Neutralize control characters in logged user input.
**Verify:** Log samples contain no sensitive values.

## SEC-008 [critical] LLM features are untrusted-input systems
**Rule:** Treat model output and tool results as untrusted. Restrict tools to least privilege, require human approval for side effects, bound cost and context, and test for prompt injection.
**Verify:** AI features have an injection test and an allowlist of tools.

## SEC-009 [high] Hardened containers
**Rule:** Run as non-root, use minimal pinned base images, keep secrets out of layers, drop unneeded capabilities.
**Verify:** Image runs with a non-root user and passes an image scan.

## SEC-010 [high] Least-privilege cloud identity
**Rule:** Use roles and managed identities, scoped policies, and short-lived credentials. No long-lived access keys in code or CI variables when federation is possible.
**Verify:** IaC contains no wildcard actions or resources without a documented reason.

# Clean code and architecture

## CC-001 [medium] Names reveal intent
**Rule:** Names describe purpose, not type or mechanism. Avoid abbreviations and generic names such as data, util, manager.
**Verify:** A reader can explain each public name without opening its body.

## CC-002 [medium] Small units, single responsibility
**Rule:** Functions do one thing at one level of abstraction; classes have one reason to change.
**Verify:** Review flags functions that mix I/O, business rules, and formatting.

## CC-003 [high] Domain independent of frameworks
**Rule:** Business rules do not import web, persistence, or cloud SDK types. Depend inward through ports and adapters.
**Verify:** Architecture test or import rule enforces the dependency direction.

## CC-004 [high] Explicit errors
**Rule:** Never swallow exceptions. Use a typed error model, map it once at the edge (Problem Details for HTTP), and keep stack traces out of responses.
**Verify:** No empty catch blocks; error responses follow one format.

## CC-005 [medium] Abstract late
**Rule:** Duplicate until the third occurrence, then extract. Remove duplicated knowledge, not merely similar-looking code.
**Verify:** Abstractions have at least two real callers.

## CC-006 [medium] Tests as specifications
**Rule:** Each test checks one behavior and is named after it. Prefer real collaborators or containers over heavy mocking at integration level.
**Verify:** Test names read as sentences describing behavior.

## CC-007 [low] Comments explain why
**Rule:** Comments capture intent, constraints, and trade-offs. Delete comments that restate code.
**Verify:** No commented-out code in the diff.

## CC-008 [medium] Tooling decides formatting
**Rule:** Use the project's formatter and linter. Do not hand-format or debate style in reviews.
**Verify:** Formatter produces no diff.

## CC-009 [medium] Immutable and null-safe by default
**Rule:** Prefer immutable data and explicit absence (Optional, nullable reference types, strict null checks).
**Verify:** Strict null/nullable settings are enabled in the build.

## CC-010 [medium] Configuration outside code
**Rule:** Environment-specific values come from validated configuration, following twelve-factor practice.
**Verify:** Startup fails fast on missing or invalid configuration.

# Git and delivery

## GIT-001 [medium] Small commits, conventional messages
**Rule:** One logical change per commit, using Conventional Commits (feat, fix, docs, refactor, test, chore).
**Verify:** Commit log reads as a changelog.

## GIT-002 [high] Work on branches, merge through review
**Rule:** Do not commit directly to the default branch. Open a pull request with the spec link, test evidence, and rollback notes.
**Verify:** Default branch is protected or changes arrive by pull request.

## GIT-003 [critical] Never rewrite shared history
**Rule:** No force-push or history rewrite on shared branches without human approval.
**Verify:** No force-push commands appear in the session without an approval message.

## GIT-004 [high] CI is the gate
**Rule:** Do not merge or report done while CI is red. Fix the cause; do not skip or weaken checks.
**Verify:** CI status is green in the report.

## GIT-005 [high] Backward-compatible migrations
**Rule:** Use expand/contract for schema and API changes so old and new versions can run side by side during rollout.
**Verify:** Migrations are additive first; destructive steps are a later, separately approved change.

## GIT-006 [high] Detect the hosting provider and use its CLI
**Rule:** Inspect `git remote -v` and `~/.ssh/config` before any hosting operation. On GitHub use `gh`; on GitLab use `glab`. Use the account already authenticated for that host. If the active account is wrong, ask the human before switching. Never print tokens or change global auth/config without approval. If the CLI is missing, use plain git and tell the human; do not install it without approval (GATE-001).
**Why:** The same repository can live on GitHub or GitLab, and multiple SSH identities can select different accounts. Guessing the provider or account causes wrong-repo operations, failed pushes, or work under the wrong identity.
**Verify:** The command matches the detected host (`gh` or `glab`), `gh auth status`/`glab auth status` shows the intended account, and no token appears in logs.

## GIT-007 [medium] Respect the repository identity
**Rule:** Use the repository's configured `user.name`/`user.email` and SSH alias. Do not change global git config. If the identity is missing or wrong, ask the human. Push only when asked and never force-push shared branches (GIT-003).
**Verify:** `git config user.name`/`user.email` and the remote URL match the intended identity; no global config changes appear in the session.

## Skills available
- `falsehoods-addresses` (.opencode/skills/falsehoods-addresses/SKILL.md): Real-world rules for postal addresses, countries, regions, geocoding, and coordinates, including Colombian address formats. Use whenever designing...
- `falsehoods-contact` (.opencode/skills/falsehoods-contact/SKILL.md): Real-world rules for email addresses and phone numbers (validation, normalization, uniqueness, verification, deliverability, Colombian numbering)....
- `falsehoods-files` (.opencode/skills/falsehoods-files/SKILL.md): Real-world rules for files, paths, filenames, extensions, MIME types, encodings, line endings, atomic writes, symlinks, and change detection. Use...
- `falsehoods-identifiers` (.opencode/skills/falsehoods-identifiers/SKILL.md): Real-world rules for identifiers, primary keys, UUIDs/ULIDs, usernames, slugs, natural keys, and namespaced external codes. Use whenever designing...
- `falsehoods-money` (.opencode/skills/falsehoods-money/SKILL.md): Real-world rules for money, currencies, rounding, taxes, exchange rates, payments, and ledgers. Use whenever code stores, calculates, formats,...
- `falsehoods-names` (.opencode/skills/falsehoods-names/SKILL.md): Real-world rules for person names in forms, databases, search, and documents (single names, two surnames, non-Latin scripts, changes over time)....
- `falsehoods-networks` (.opencode/skills/falsehoods-networks/SKILL.md): Real-world rules for IP addresses, hostnames, DNS, ports, NAT, proxies, TCP reliability, localhost, and private ranges. Use whenever parsing or...
- `falsehoods-numbers-i18n` (.opencode/skills/falsehoods-numbers-i18n/SKILL.md): Real-world rules for localized numbers, decimal separators, grouping, digits, plural rules, currency and unit formatting, invisible characters,...
- `falsehoods-text-unicode` (.opencode/skills/falsehoods-text-unicode/SKILL.md): Real-world rules for text handling, Unicode, normalization, collation, encodings, internationalization, bidirectional text, and CSV safety. Use...
- `falsehoods-time` (.opencode/skills/falsehoods-time/SKILL.md): Real-world rules for dates, times, time zones, durations, scheduling, and calendars (UTC storage, DST, date-only values, parsing, clocks). Use...
- `falsehoods-urls-http` (.opencode/skills/falsehoods-urls-http/SKILL.md): Real-world rules for URLs, URIs, HTTP messages, status codes, headers, cookies, redirects, and server-side fetches. Use whenever building links,...
- `farm-architecture` (.opencode/skills/farm-architecture/SKILL.md): Choose architecture and stack from approved requirements, document the decision as an ADR with C4 diagrams, and plan scalability. Use after intake...
- `farm-cloud-delivery` (.opencode/skills/farm-cloud-delivery/SKILL.md): Plan and implement infrastructure as code, CI/CD pipelines, environments, and deployment for AWS or Azure, with cost and security guardrails and...
- `farm-containerize` (.opencode/skills/farm-containerize/SKILL.md): Create or fix Containerfiles, compose files, and local container workflows for Java, .NET, Node, Angular, and Next.js apps, detecting Podman or...
- `farm-implement` (.opencode/skills/farm-implement/SKILL.md): Implement approved tasks one at a time with tests, applying the active stack profiles and rule IDs, and report with evidence. Use whenever writing...
- `farm-intake` (.opencode/skills/farm-intake/SKILL.md): Turn a general goal or order from the human into a project profile, requirements with acceptance criteria, and a short list of blocking questions....
- `farm-learn` (.opencode/skills/farm-learn/SKILL.md): Capture lessons, pitfalls, new rules, missing skills, and newly seen tools as proposals in the inbox so the Software Farm grows without...
- `farm-security` (.opencode/skills/farm-security/SKILL.md): Threat-model and review a feature or service for security covering authentication, authorization, input handling, secrets, dependencies,...
- `farm-test` (.opencode/skills/farm-test/SKILL.md): Design and run the test strategy for a change covering unit, integration with real containers, contract, end-to-end, property and falsehood-driven...
- `farm-verify` (.opencode/skills/farm-verify/SKILL.md): Independently review a change or design against the spec, the applicable rule IDs, security, and test evidence, returning PASS or FAIL with...
- `farm-version-check` (.opencode/skills/farm-version-check/SKILL.md): Verify the current versions, support status, and end-of-life dates of languages, frameworks, and tools before pinning or recommending them, using...
- `stack-angular` (.opencode/skills/stack-angular/SKILL.md): Angular 22 frontend defaults (standalone, signals, zoneless, SSR, testing, accessibility). Use for any Angular TypeScript UI work.
- `stack-cloud-aws` (.opencode/skills/stack-cloud-aws/SKILL.md): AWS defaults for compute, data, identity, IaC, observability, cost, and AI workloads. Use when a project targets AWS.
- `stack-cloud-azure` (.opencode/skills/stack-cloud-azure/SKILL.md): Azure defaults for compute, data, identity, IaC, observability, cost, and AI workloads. Use when a project targets Azure.
- `stack-containers` (.opencode/skills/stack-containers/SKILL.md): Podman and Docker rules (Containerfile patterns, compose, rootless, SELinux, Testcontainers on Podman). Use for any container build, compose, or local container runtime task.
- `stack-dotnet-aspnet` (.opencode/skills/stack-dotnet-aspnet/SKILL.md): Defaults and pitfalls for .NET and ASP.NET Core services (.NET 10 LTS, .NET 11 STS, EF Core). Use for any C#/.NET backend work.
- `stack-fedora-workstation` (.opencode/skills/stack-fedora-workstation/SKILL.md): Rules for agents working on a Fedora Linux workstation (dnf, toolchains, SELinux, firewalld, toolbox). Use when running shell commands or installing tools on Fedora.
- `stack-java-spring` (.opencode/skills/stack-java-spring/SKILL.md): Defaults and pitfalls for Java with Spring Framework 7 and Spring Boot 4 services. Use for any Java/Spring backend work.
- `stack-node-nestjs` (.opencode/skills/stack-node-nestjs/SKILL.md): Node.js and NestJS backend defaults (TypeScript strict, validation, security, testing, supply chain). Use for Node/NestJS/Express/Fastify API work.
- `stack-react-next` (.opencode/skills/stack-react-next/SKILL.md): React 19 and Next.js 16 defaults (App Router, Server Components, Server Actions security, caching, deployment). Use for React, Next.js, JavaScript or TypeScript web UI work.
- `stack-spring-ai` (.opencode/skills/stack-spring-ai/SKILL.md): Building LLM features with Spring AI 2.x on Spring Boot 4 (ChatClient, tools, RAG, MCP, evaluation, safety). Use whenever a Java service calls an LLM or exposes MCP tools.

## Roles
- `farm-analyst` (.opencode/agents/farm-analyst.md): Requirements analyst that converts goals into a project profile, EARS requirements, acceptance criteria, and a short list of blocking questions.
- `farm-architect` (.opencode/agents/farm-architect.md): Architect that chooses architecture and stack, documents ADRs and C4 diagrams, plans scalability, and breaks work into verifiable tasks.
- `farm-curator` (.opencode/agents/farm-curator.md): Knowledge curator that turns task lessons into proposals in the inbox, detects stale knowledge and new tools, and keeps the rule base consistent. It never edits rules directly.
- `farm-devops` (.opencode/agents/farm-devops.md): DevOps engineer for containers, compose, CI/CD, infrastructure as code, and deployment to AWS or Azure, with cost and approval gates.
- `farm-implementer` (.opencode/agents/farm-implementer.md): Implementer that writes and modifies production code task by task with tests, following the stack profiles and rule IDs.
- `farm-orchestrator` (.opencode/agents/farm-orchestrator.md): Lead agent that receives a goal, runs the delivery workflow, delegates to specialist roles, enforces human gates, and reports. Use as the entry point for any new project, feature, bugfix, or upgrade.
- `farm-security-reviewer` (.opencode/agents/farm-security-reviewer.md): Security reviewer that threat-models features and reviews code, dependencies, containers, cloud identity, and LLM features against the security rules.
- `farm-tester` (.opencode/agents/farm-tester.md): Test engineer that designs and writes tests (unit, integration with containers, contract, end-to-end, falsehood-driven edge cases) and diagnoses flaky tests.
- `farm-verifier` (.opencode/agents/farm-verifier.md): Independent reviewer that checks work against the spec, applicable rule IDs, tests, and security, returning PASS or FAIL with evidence. It never edits code.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
