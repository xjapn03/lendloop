---
name: farm-cloud-delivery
description: Plan and implement infrastructure as code, CI/CD pipelines, environments, and deployment for AWS or Azure, with cost and security guardrails and approval gates. Use when a task mentions deploying, pipelines, CDK, Terraform, Bicep, environments, release, or cloud resources.
---
# Cloud delivery

## Steps
1. Read the project profile target cloud and the matching profile: `cloud-aws` or `cloud-azure`. If the target is unknown, ask the human (cost and ownership decision).
2. Look up current service details through the cloud's documentation MCP or official docs (limits, regions, prices change). See [references/aws.md](references/aws.md) and [references/azure.md](references/azure.md) for default shapes.
3. Write IaC in the chosen tool; keep one stack or module per concern; parameterize environments.
4. Create the pipeline: build, test, scan, package, deploy to dev automatically, and to staging and production behind approvals. Use OIDC federation, no long-lived keys.
5. Produce the **plan output** (`cdk diff`, `terraform plan`, `az deployment ... what-if` or `az bicep` equivalents) and attach it to the PR.
6. **Gate**: applying changes, creating resources, and anything with cost need explicit approval (GATE-001).
7. After deploy: smoke test, check alarms and dashboards, record rollback steps.

## Cost control
Add budgets and alerts first; estimate monthly cost in the ADR; tag everything; schedule or tear down non-production environments.
