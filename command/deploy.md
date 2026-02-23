---
description: Deploy an application to a target environment (local, k3s, azure)
agent: dev
---

The user's arguments are available in `$ARGUMENTS`. Parse the deployment target (local, k3s, azure) from the arguments.

## Instructions

1. Parse the deployment target from the user's request:
   - `local` — run locally on Mac
   - `k3s` — deploy to K3s Raspberry Pi cluster
   - `azure` — deploy to Azure (requires Terraform)

2. For each target:

### Local Deployment
- Build the application
- Run it locally with appropriate environment variables
- Verify it's running and accessible

### K3s Deployment
- **Build** the container image with a NEW SemVer tag (NEVER reuse tags):
  - Check existing tags: `docker images <app-name>` or check the registry
  - Increment the patch version (or minor/major as appropriate)
  - Build: `docker build -t k3s.rozen:5000/<app-name>:<new-version> .`
- **Push** to the insecure registry: `docker push k3s.rozen:5000/<app-name>:<new-version>`
- **Deploy** Kubernetes manifests:
  - Update the image tag in the deployment manifest
  - Apply: `kubectl apply -f <manifest>`
  - Use path-based routing with Traefik Ingress (MANDATORY)
- **Verify**: Check pod status, wait for rollout, test the endpoint

### Azure Deployment
- **Infrastructure**: Use Terraform (MANDATORY for all Azure resources)
  - For Azure deployments, load skill{{ name: "terraform" }} for IaC patterns and best practices.
  - `terraform plan` -> review -> `terraform apply`
- **Application**: Deploy to the provisioned infrastructure
- **Verify**: Check health endpoints, review Azure portal

3. Report deployment status:
   - Target environment
   - Version deployed
   - URL/endpoint
   - Health check result

## Guardrails
- NEVER reuse container image tags on K3s — always increment SemVer
- ALWAYS use Terraform for Azure infrastructure — no manual az commands for provisioning
- ALWAYS use path-based routing with Traefik on K3s
- ALWAYS verify the deployment is healthy before reporting success
- K3s registry is HTTP (insecure) at k3s.rozen:5000 — configure Docker daemon accordingly
