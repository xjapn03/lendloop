# AWS default shapes

## Contents
- Web API on containers
- Event-driven serverless
- Pipeline

## Web API on containers
Application Load Balancer → ECS Fargate service (private subnets, autoscaling) → RDS/Aurora PostgreSQL (multi-AZ in production) with Secrets Manager; images in ECR; logs to CloudWatch; WAF in front when public.

## Event-driven serverless
API Gateway or Lambda function URLs → Lambda → DynamoDB or Aurora Serverless; SQS and EventBridge for decoupling with dead-letter queues; X-Ray or OpenTelemetry tracing.

## Pipeline
GitHub Actions or CodePipeline with OIDC to a deploy role per environment; steps: test, build image, scan, push, `cdk diff`/`terraform plan`, manual approval for production, deploy, smoke test.
