---
name: terraform
description: Use when provisioning Azure infrastructure with Terraform, managing remote state, reviewing plans, or applying infrastructure changes safely.
---

# Terraform IaC Skill

Patterns and best practices for managing infrastructure with Terraform, focused on Azure deployments.

## Prerequisites

- Terraform MCP server configured in `opencode.json`
- Azure CLI authenticated (`az login`)
- Terraform state backend configured (Azure Storage recommended)

## Project Structure

```text
infrastructure/
├── environments/
│   ├── dev/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── terraform.tfvars
│   ├── staging/
│   └── prod/
├── modules/
│   ├── networking/
│   ├── compute/
│   ├── storage/
│   └── monitoring/
├── backend.tf
├── providers.tf
└── versions.tf
```

## Azure Best Practices

### State Management

- Use Azure Storage Account for remote state
- Enable state locking with Azure Blob lease
- Enable encryption at rest on the storage account (mandatory — state files may contain secrets)
- Use SAS tokens with minimum required permissions for state access
- Separate state files per environment
- Never commit `.tfstate` files

### Resource Naming

- Follow Azure naming conventions: `<resource-type>-<workload>-<environment>-<region>-<instance>`
- Use locals for consistent naming:

```hcl
locals {
  name_prefix = "${var.project}-${var.environment}-${var.region}"
}
```

### Security

- Use Azure Key Vault for secrets
- Enable managed identities over service principals
- Use Private Endpoints where possible
- Enable diagnostic logging on all resources
- Use Network Security Groups with least privilege

### Cost Control

- Tag all resources: `environment`, `project`, `owner`, `cost-center`
- Use `prevent_destroy` lifecycle on critical resources
- Right-size VMs — start small, scale up
- Use spot instances for non-critical workloads
- Set up Azure Cost Management alerts

## Workflow

### Plan -> Review -> Apply

1. `terraform init` — initialize providers and modules
2. `terraform plan -out=tfplan` — always save plan to file
3. Review the plan carefully — check for destroys
4. `terraform apply tfplan` — apply the saved plan
5. Verify resources in Azure portal or CLI

### Destroy (careful!)

1. `terraform plan -destroy -out=tfplan`
2. Review VERY carefully
3. `terraform apply tfplan`

## Common Patterns

### Resource Group + VNet

```hcl
resource "azurerm_resource_group" "main" {
  name     = "${local.name_prefix}-rg"
  location = var.region
  tags     = local.common_tags
}

resource "azurerm_virtual_network" "main" {
  name                = "${local.name_prefix}-vnet"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  address_space       = ["10.0.0.0/16"]
  tags                = local.common_tags
}
```

### Container Registry

```hcl
resource "azurerm_container_registry" "main" {
  name                = replace("${local.name_prefix}acr", "-", "")
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Basic"
  admin_enabled       = false
  tags                = local.common_tags
}
```

## Guardrails

- Always run `terraform plan` before `apply`
- Never `apply` without reviewing the plan
- Use `-target` sparingly — prefer full plans
- Lock provider versions in `versions.tf`
- Keep modules small and focused
