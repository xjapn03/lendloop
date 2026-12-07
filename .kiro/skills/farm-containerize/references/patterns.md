# Containerfile patterns

## Contents
- Java (Spring Boot)
- .NET
- Node (NestJS)
- Next.js
- Angular static site
- Local compose example

## Java (Spring Boot)
Prefer Buildpacks (`./mvnw spring-boot:build-image`). For a Containerfile: build stage on a JDK image runs the wrapper build and extracts layers (`java -Djarmode=tools -jar app.jar extract --layers` or the Boot-documented layer tool for your version); runtime stage on a JRE image, non-root user, `JAVA_TOOL_OPTIONS` with container-aware memory (for example `-XX:MaxRAMPercentage=75`).

## .NET
SDK container publish (`dotnet publish /t:PublishContainer`) or multi-stage: SDK stage restores and publishes, runtime stage on the official ASP.NET runtime image (slim or chiseled), run as the non-root `app` user, set `ASPNETCORE_HTTP_PORTS=8080`.

## Node (NestJS)
Stage 1 installs all dependencies with the frozen lockfile and builds; stage 2 installs production dependencies only, copies `dist`, runs as the `node` user, uses `CMD ["node","dist/main.js"]` (no package-manager wrapper, so signals reach the process).

## Next.js
Set `output: 'standalone'`; copy `.next/standalone`, `.next/static`, and `public` into a slim runtime image; run as a non-root user; expose a health route.

## Angular static site
Build stage runs `ng build`; runtime stage serves the output with an unprivileged web server image listening on a high port; configure SPA fallback and security headers. For SSR builds, run the Node server like the Node pattern.

## Local compose example
```yaml
services:
  db:
    image: docker.io/library/postgres:17
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
      POSTGRES_DB: app
    secrets: [db_password]
    ports: ["5432:5432"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
    volumes:
      - dbdata:/var/lib/postgresql/data:Z
volumes:
  dbdata:
secrets:
  db_password:
    file: ./.secrets/db_password
```
Pin the image to a verified patch version or digest before committing; keep `.secrets/` out of git.
