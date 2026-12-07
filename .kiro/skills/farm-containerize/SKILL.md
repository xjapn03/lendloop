---
name: farm-containerize
description: Create or fix Containerfiles, compose files, and local container workflows for Java, .NET, Node, Angular, and Next.js apps, detecting Podman or Docker first and handling rootless, SELinux, and Testcontainers. Use whenever a task mentions containers, images, compose, Podman, Docker, or local dependencies such as databases.
---
# Containerize

## Steps
1. **Detect** the runtime: `python3 tools/farm.py doctor` or `podman --version`, `docker --version`, and whether `docker` is a Podman shim. Follow the containers profile (CTR-*).
2. **Pick the pattern** from [references/patterns.md](references/patterns.md) for the stack.
3. Write a multi-stage `Containerfile`, a `.containerignore`, and a `compose.yaml` for local dependencies only.
4. Build and run: use the detected engine, quote the commands and output. Confirm non-root user and health.
5. On Fedora (SELinux enforcing, rootless): label bind mounts with `:Z`, use high ports, and use `--userns=keep-id` when file ownership matters.
6. Wire tests: Testcontainers settings from CTR-007; document environment variables in the README.
7. Scan the image if a scanner is installed (for example Trivy) and report findings.

## Gates
Removing images or volumes, system prune, privileged containers, and pushing images to a registry need approval.
