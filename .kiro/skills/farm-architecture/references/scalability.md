# Scalability and resilience levers

Apply in order; stop when the requirement is met.

## Contents
- Measure first
- Application level
- Data level
- Platform level
- Resilience patterns

## Measure first
Define the target (requests per second, p95 latency, concurrent users) and load test before optimizing. Record results in the ADR.

## Application level
Stateless instances behind a load balancer; externalize sessions; cache hot reads; pagination everywhere; async processing for slow work; backpressure and timeouts on every outbound call.

## Data level
Indexes from real query plans; read replicas for read-heavy loads; connection pooling; partitioning only when tables are huge; archive cold data; avoid cross-service joins.

## Platform level
Horizontal autoscaling on a meaningful metric (CPU, queue depth, requests); CDN for static assets; managed queues and topics for decoupling; multi-AZ by default for production.

## Resilience patterns
Timeouts, retries with exponential backoff and jitter, circuit breakers, bulkheads, idempotency keys, dead-letter queues, graceful degradation, and tested restores. Define SLOs and alert on error budget burn.
