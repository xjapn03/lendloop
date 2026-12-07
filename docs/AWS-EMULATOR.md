# Local AWS emulator notes

The local checkout `Proyects/GITHUB/aws-emulator` was inspected on 2026-12-07. It
contained only a `.git` directory and the branch was broken; there was no README,
source, or runnable emulator. It was **not used** for this project.

`Proyects/GITHUB/floci-local/docker-compose.yml` starts `floci/floci` on port 4566,
which can emulate some AWS-style APIs (S3-like object storage, for example). It
does **not** emulate Lightsail, Route 53, or the instance networking used here, so
it cannot validate this deployment.

## Recommendation

- Use **real AWS Builder credits** for the Lightsail deployment. The Terraform
  stack is small and the budget alert is set to $20/month.
- Use `terraform plan` as the pre-apply safety check; never apply from a console
  change.
- If you want a local object-store emulator for future S3 features, use
  `floci-local` or LocalStack, but keep it out of the deployment path.
- Tear down the Lightsail instance and snapshots when the interview process ends.

This note is recorded so a future agent does not assume the local `aws-emulator`
checkout is a working substitute for AWS.
