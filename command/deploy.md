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

2. Discover and use the repository's existing build, deployment, manifest, and verification workflows. Validate all names, versions, paths, namespaces, and URLs before placing them in shell arguments.

### Local Deployment

- Build the application
- Run it locally with appropriate environment variables
- Verify it is running and accessible, then report the process and how to stop it
- Do not impose remote-deployment confirmation requirements on an ordinary local run

### K3s Deployment

- **Preflight**:
  - Determine the application, namespace, deployment, container, manifest, current image, endpoint, and rollback command.
  - Choose a new strict SemVer tag and validate the application name and tag before constructing the image:

    ```sh
    printf '%s\n' "$APP_NAME" |
      grep -Eq '^[a-z0-9]+([._-][a-z0-9]+)*(/[a-z0-9]+([._-][a-z0-9]+)*)*$' || {
      printf '%s\n' 'Deployment aborted: invalid registry repository name.' >&2
      exit 1
    }
    printf '%s\n' "$NEW_VERSION" |
      grep -Eq '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' || {
      printf '%s\n' 'Deployment aborted: image tag must be strict SemVer.' >&2
      exit 1
    }
    IMAGE="k3s.rozen:5000/${APP_NAME}:${NEW_VERSION}"
    ```

  - Check the registry itself, not the local Docker cache. Treat only HTTP `404` as unused; `200` means the tag already exists, and any other status or transport error aborts:

    ```sh
    require_unused_registry_tag() {
      status="$(curl --silent --show-error --head --output /dev/null --write-out '%{http_code}' \
        --header 'Accept: application/vnd.docker.distribution.manifest.v2+json' \
        "http://k3s.rozen:5000/v2/${APP_NAME}/manifests/${NEW_VERSION}")" || return 1
      case "$status" in
        404) return 0 ;;
        200) printf '%s\n' "Deployment aborted: registry tag already exists: $IMAGE" >&2 ;;
        *) printf '%s\n' "Deployment aborted: registry returned HTTP $status." >&2 ;;
      esac
      return 1
    }
    require_unused_registry_tag || exit 1
    ```

- **Plan and confirm**:
  - Show the current image, proposed immutable image, affected resources, endpoint, rollout checks, and rollback command.
  - Ask for explicit human confirmation of the K3s mutation and rollback policy. Do not push, edit deployment state, or apply manifests on an ambiguous response.
- **Build and push**:
  - Build with `docker build --tag "$IMAGE" .`
  - Run `require_unused_registry_tag` again immediately before `docker push "$IMAGE"` to reduce tag races. Never overwrite an existing tag.
- **Deploy**:
  - Update the image tag in the deployment manifest
  - Preview with `kubectl diff --filename "$MANIFEST"`; a diff exit status of `1` means changes are present, while values greater than `1` abort.
  - Apply with `kubectl apply --filename "$MANIFEST"`
  - Use path-based routing with Traefik Ingress (MANDATORY)
- **Verify**:
  - Wait with `kubectl rollout status --namespace "$NAMESPACE" "deployment/$DEPLOYMENT" --timeout=5m`
  - Confirm the running image digest/tag, pod readiness, events, and the health endpoint.
  - If verification fails, do not report success. Follow the rollback policy confirmed before deployment, verify the rollback, and report both the failed and restored versions.

### Azure Deployment

- **Infrastructure**: Use Terraform (MANDATORY for all Azure resources)
  - For Azure deployments, load skill{{ name: "terraform" }} for IaC patterns and best practices.
  - Run the repository's configured formatting/validation checks.
  - Create a saved plan with `terraform plan -input=false -out="$PLAN_FILE"`.
  - Show the complete plan summary, highlighting creates, updates, replacements, destroys, target subscription/environment, verification, and rollback approach.
  - Require explicit human confirmation after plan review and before `terraform apply -input=false "$PLAN_FILE"`.
- **Application**: Deploy to the provisioned infrastructure
- **Application mutation**: If application deployment is separate from Terraform, preview it and obtain explicit confirmation before executing it.
- **Verify**: Check Terraform outputs/resource state, deployment status, logs, and health endpoints.
- **Rollback**: Never destroy or roll back automatically. On failure, report partial state and prepare a new reviewed plan that restores the last known-good configuration.

1. Report deployment status:
   - Target environment
   - Version deployed
   - URL/endpoint
   - Health check result
   - Verification evidence and rollback status, if used

## Guardrails

- NEVER reuse remote container image tags; a local Docker cache check is not proof that a tag is unused
- NEVER perform a K3s registry/cluster or Azure mutation without explicit human confirmation of the displayed plan
- ALWAYS use Terraform for Azure infrastructure — no manual az commands for provisioning
- ALWAYS use path-based routing with Traefik on K3s
- ALWAYS verify the deployment is healthy before reporting success
- K3s registry is HTTP (insecure) at k3s.rozen:5000 — this is a local-network-only registry; never expose it to the internet
- For Azure deployments, ALWAYS secure Terraform state: use encrypted remote backend (Azure Storage with encryption at rest enabled)
- NEVER hardcode secrets in deployment manifests — use Kubernetes Secrets or external secret managers
