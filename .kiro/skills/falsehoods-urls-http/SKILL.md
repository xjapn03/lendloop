---
name: falsehoods-urls-http
description: Real-world rules for URLs, URIs, HTTP messages, status codes, headers, cookies, redirects, and server-side fetches. Use whenever building links, routing, webhooks, crawlers, proxies, API clients, URL validation, or any feature that follows, stores, or fetches a URL.
---
# URLs and HTTP

Distilled from the falsehoods literature on URLs, REST APIs, and the web. Sources: https://github.com/kdeldycke/awesome-falsehood (Web), https://www.netmeister.org/blog/urls.html, and https://www.rfc-editor.org/rfc/rfc3986.

## URL-001 [high] A URL is a structured reference, not a string to split
**Rule:** Parse and build URLs with a standards-compliant library (RFC 3986 or WHATWG URL). Do not split on `/`, `?`, `#`, or `:` manually.
**Verify:** Tests round-trip URLs with IPv6 hosts, userinfo, non-default ports, percent-encoding, and fragments.

## URL-002 [high] Hosts, IDNs, and ports are not simple
**Rule:** Accept IPv6 literals in brackets, IDN/Unicode hosts (punycode), and explicit ports. Do not assume `host:port` or that the host is ASCII.
**Verify:** Tests parse `https://[2001:db8::1]:8443/`, `https://münich.example/`, and `https://example.com:443/`.

## URL-003 [critical] A valid URL is not a safe URL
**Rule:** Validate scheme and destination separately. For server-side fetches, block internal ranges, redirects to them, and non-HTTP schemes (SSRF). Never trust a URL because it parses.
**Why:** `http://169.254.169.254/` is a valid URL and a cloud metadata credential leak.
**Verify:** Tests reject `file:`, `gopher:`, `http://127.0.0.1`, `http://[::1]`, `http://169.254.169.254`, and redirect chains to private ranges.

## URL-004 [high] HTTP status classes are not two buckets
**Rule:** Handle 1xx, 2xx, 3xx, 4xx, and 5xx explicitly. Follow redirects with a limit, preserve method semantics, and treat 204/304 as no body. Do not treat any 3xx as success.
**Verify:** Tests cover 301/302/307/308, 204, 304, 401, 429 with `Retry-After`, and 5xx retries with backoff.

## URL-005 [medium] Headers are case-insensitive and repeatable
**Rule:** Compare header names case-insensitively and support multiple values (`Set-Cookie`, `Via`, `Forwarded`). Do not model headers as a single-value map when repeats matter.
**Verify:** Tests send repeated headers and mixed-case names and read every value.

## URL-006 [medium] Cookies are scoped, not global
**Rule:** Respect Domain, Path, Secure, HttpOnly, SameSite, and expiry. A cookie for `example.com` is not automatically valid for every subdomain or port.
**Verify:** Tests cover cross-subdomain use, `__Host-`/`__Secure-` prefixes, and SameSite behavior.

## URL-007 [medium] The raw URL is not a stable identity
**Rule:** Canonicalize (scheme/host case, default ports, percent-encoding, trailing-slash policy) before using a URL as a key or cache key.
**Verify:** Tests treat equivalent forms as one key and document the canonical form.
