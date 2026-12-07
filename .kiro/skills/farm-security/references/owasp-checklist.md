# Security checklist (web and API, condensed)

## Contents
- Access control
- Authentication and sessions
- Injection and input
- Data protection
- Configuration and supply chain
- Logging and monitoring
- LLM applications

## Access control
- Every endpoint is authenticated unless explicitly public.
- Object-level checks on every read, update, and delete (IDOR/BOLA).
- Function-level checks for admin features; no client-side-only enforcement.
- Multi-tenant filters applied in the data layer.

## Authentication and sessions
- Use a proven identity provider or framework; no hand-rolled crypto or password storage.
- Strong password hashing (Argon2id, bcrypt, or scrypt) if passwords exist; MFA for privileged users.
- Short-lived tokens, rotation, secure cookie flags, logout invalidation.
- Rate limit login and recovery flows.

## Injection and input
- Parameterized queries; safe template engines; encode output by context.
- Validate type, length, range, and format; reject unknown fields.
- File uploads: type and size limits, random names, storage outside web root, malware scanning when needed.
- SSRF: allowlist outbound destinations for user-supplied URLs.

## Data protection
- TLS in transit; encryption at rest with managed keys.
- Minimize personal data; define retention; mask in logs and non-production data.

## Configuration and supply chain
- No default credentials; debug modes off in production; security headers set.
- Lockfiles, audits, pinned base images, signed artifacts when feasible.

## Logging and monitoring
- Log authentication events and access denials with correlation IDs, without secrets.
- Alerts on anomalies; tested incident contacts.

## LLM applications
- Untrusted input includes retrieved documents and tool output (indirect injection).
- Separate instructions from data; restrict tools and scopes; confirm side effects with a human.
- Limit tokens, rate, and spend; log without raw PII; test with known injection strings.
