---
name: falsehoods-networks
description: Real-world rules for IP addresses, hostnames, DNS, ports, NAT, proxies, TCP reliability, localhost, and private ranges. Use whenever parsing or storing addresses, resolving hosts, reading forwarded headers, writing network clients or servers, rate limiting, allowlists, or diagnosing connectivity.
---
# Networks and addresses

Distilled from the falsehoods literature on networks and distributed systems. Sources: https://github.com/kdeldycke/awesome-falsehood (Networks), https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing, and https://ma.ttias.be/theres-more-than-one-way-to-write-an-ip-address/.

## NETW-001 [high] An IP address has many textual forms
**Rule:** Parse IPs with a library, not string equality. IPv4 may accept leading zeros, hex, or octal in some parsers; IPv6 compresses zeros, supports IPv4-mapped forms, and uses zone IDs.
**Verify:** Tests treat equivalent IPv4/IPv6 spellings as the same address and reject ambiguous input.

## NETW-002 [high] Hostnames are not addresses
**Rule:** Resolve DNS explicitly and handle zero, one, or many records; TTLs and answers change. Do not cache A/AAAA records indefinitely or assume a stable mapping.
**Verify:** Tests handle NXDOMAIN, multiple A/AAAA records, CNAME chains, and rotation.

## NETW-003 [high] The peer address is not the origin
**Rule:** Account for NAT, proxies, load balancers, and `X-Forwarded-For`/`Forwarded`. Trust forwarded headers only from known proxies; the socket address is the last hop.
**Verify:** Tests spoof `X-Forwarded-For` from an untrusted source and confirm it is ignored.

## NETW-004 [high] TCP does not make the application reliable
**Rule:** Connections drop, duplicate, reorder, and time out. Use idempotency keys, explicit timeouts, retries with backoff, and deduplication.
**Verify:** Tests replay a duplicate request and confirm one effect; timeouts do not hang indefinitely.

## NETW-005 [medium] “Localhost” is not one address
**Rule:** Do not assume `localhost` is only IPv4. Bind or connect to explicit addresses, or handle both `127.0.0.1` and `::1`; scoped IPv6 addresses include a zone.
**Verify:** Tests connect over IPv4 and IPv6 and handle `fe80::1%eth0`.

## NETW-006 [medium] MTU, fragmentation, and private ranges matter
**Rule:** Do not assume a maximum packet size or that loopback/private/link-local ranges are the only special ones. Validate ranges with a library and consider IPv6.
**Verify:** Tests cover large payloads, `10/8`, `172.16/12`, `192.168/16`, `100.64/10`, `fe80::/10`, and `fc00::/7`.
