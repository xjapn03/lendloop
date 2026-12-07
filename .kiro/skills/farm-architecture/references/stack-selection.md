# Stack and style selection

## Contents
- Architecture style
- Backend language and framework
- Frontend
- Data
- Cloud target
- Decision record rule

## Architecture style
| Situation | Choose |
|---|---|
| Single team, unclear boundaries, early product | Modular monolith (Spring Modulith, .NET modules, Nest modules) |
| Independent scaling or release cadence proven by metrics | Extract the specific module as a service |
| Bursty event-driven workloads, small team, pay per use | Serverless functions plus managed queues |
| Heavy integration with many external systems | Hexagonal architecture with explicit adapters; consider messaging |
| Strong audit trail and temporal queries required | Append-only ledger or event log for that aggregate only |

## Backend language and framework
| Signal | Choose |
|---|---|
| Enterprise integration, strong typing, long-lived systems, existing Java skills | Java 25 + Spring Boot 4 |
| LLM features inside a Java system | Spring AI 2.x |
| Microsoft ecosystem, Azure target, Windows or Active Directory integration | .NET 10 LTS + ASP.NET Core |
| Full-stack TypeScript team, rapid iteration, I/O bound APIs | Node.js + NestJS |
| BFF for a React app or SEO-heavy site | Next.js route handlers or server components |

## Frontend
| Signal | Choose |
|---|---|
| Large enterprise SPA, strong structure, forms-heavy, Angular skills | Angular 22 |
| SEO, content, hybrid server/client rendering | Next.js 16 |
| Interactive app without SEO needs, existing React skills | React 19 with a router and data library |

## Data
Default relational PostgreSQL (or the cloud's managed equivalent). Add Redis for caching and rate limits when measured. Add a search engine, queue, or document store only for a stated access pattern. Use SQL Server when the Microsoft stack and licensing already exist.

## Cloud target
Use the project profile. If unspecified: AWS when the team already has AWS accounts or needs its service breadth; Azure when Entra ID, Microsoft 365, or .NET integration dominates. Ask the human when both are plausible (cost and ownership decision).

## Decision record rule
Every row above is a default. Any deviation, and every choice between two plausible defaults, gets an ADR.
