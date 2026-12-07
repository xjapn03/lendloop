# Azure default shapes

## Contents
- Web API on containers
- Event-driven serverless
- Pipeline

## Web API on containers
Azure Front Door or Application Gateway (with WAF when public) → Azure Container Apps (managed identity, autoscaling rules) → Azure Database for PostgreSQL or Azure SQL; secrets in Key Vault; images in Azure Container Registry; logs to Log Analytics and Application Insights.

## Event-driven serverless
Azure Functions with Service Bus or Event Grid triggers, Cosmos DB or Azure SQL storage, dead-letter handling, and OpenTelemetry through Application Insights.

## Pipeline
GitHub Actions or Azure Pipelines using workload identity federation per environment; steps: test, build image, scan, push, Bicep `what-if`, manual approval for production, deploy, smoke test.
