---
name: farm-version-check
description: Verify the current versions, support status, and end-of-life dates of languages, frameworks, and tools before pinning or recommending them, using official sources and the lifecycle file. Use whenever choosing a version, upgrading, writing a dependency file, or when a profile's last_verified date is old.
---
# Version and lifecycle check

## Steps
1. Read `knowledge/lifecycle.json` and the `last_verified` date of the profile involved. Run `python3 tools/farm.py stale --days 90` to see stale knowledge.
2. For each component to pin (JDK, Spring Boot, Spring AI, .NET, Node, NestJS, Angular, Next.js, React, base images): consult the official release or support page, the package registry, or a docs MCP such as Context7. Prefer vendor pages over blogs.
3. Prefer an LTS or actively supported line. Prefer releases at least 14 days old unless a security fix is needed (SEC-005).
4. Compare with the installed toolchain from the doctor report; warn about end-of-life runtimes (for example .NET 8 and .NET 9 after 2026-11-10).
5. Report a table: component, chosen version, support end, source, date checked.
6. If the knowledge base is outdated, file a proposal with farm-learn (kind `profile`) including the sources.

## Do not
Pin from memory. Treat model knowledge as a hint, not evidence.
