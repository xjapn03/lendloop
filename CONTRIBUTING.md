# Contributing

1. Open an issue with the appropriate template before large changes.
2. Work on a branch and open a PR; do not push directly to `main`.
3. Use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`…).
4. Add tests for new behavior and update documentation.
5. Run the project checks before requesting review:

```bash
npm run lint
npm run typecheck
npm run test
npm run workflows:check
npm run build
```

6. Never include secrets, tokens, or personal data.

## Pull requests

- One logical change per PR.
- Link the issue or spec.
- Fill in the checklist and attach evidence.
- If the diff exceeds ~400 lines, explain why it cannot be split.

## Releases

SemVer + Conventional Commits. A human prepares releases with the project
checklist and the rollback notes in `docs/runbook.md`.
