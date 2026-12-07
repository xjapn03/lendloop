---
name: farm-test
description: Design and run the test strategy for a change covering unit, integration with real containers, contract, end-to-end, property and falsehood-driven edge cases, plus flaky-test policy. Use when adding tests, designing a test plan, setting up Testcontainers or Playwright, or when tests are slow or flaky.
---
# Test strategy

## Pyramid (default proportions)
Many fast unit tests; fewer integration tests with real dependencies in containers; few end-to-end tests for critical user journeys.

## Steps
1. List behaviors from acceptance criteria; one test per behavior, named as a sentence.
2. Add **edge-case tests from falsehoods skills** for each data type involved: names, time zones, money, addresses, email and phone, text and Unicode. Cite the rule ID in the test name or comment.
3. Integration tests use real databases and brokers via Testcontainers. On Fedora with Podman, follow CTR-007 in the containers profile.
4. Contract tests for every public API (OpenAPI schema validation or consumer-driven contracts).
5. End-to-end with Playwright for login and the main revenue or safety flows; include an accessibility scan.
6. Security tests: unauthorized access (SEC-003), input validation (SEC-002), and prompt-injection tests for LLM features (SEC-008).
7. Run the full suite twice under different time zones (for example `TZ=America/Bogota` and `TZ=Pacific/Auckland`) when time logic exists.

## Flaky tests
Quarantine within a day, file an issue, and fix the cause (time, ordering, shared state, network). Never retry silently to hide failures.

## Report
Counts and results per layer, the commands used, and gaps with reasons.
