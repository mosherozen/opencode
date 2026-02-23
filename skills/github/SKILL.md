---
name: github
description: GitHub workflow patterns for repos, issues, PRs, and Actions using the GitHub MCP server. Use when creating PRs, managing issues, setting up GitHub Actions, or working with repositories.
---

# GitHub Workflow Skill

Patterns and best practices for working with GitHub through the MCP server.

## Prerequisites

The GitHub MCP server must be configured in `opencode.json` and the user must be authenticated via `gh auth`.

## Repository Operations

### Clone & Setup
- Use `gh repo clone <owner>/<repo>` for cloning
- Always check existing remotes before adding new ones
- Set upstream tracking: `git push -u origin <branch>`

### Branch Strategy
- Feature branches: `feature/<description>` or `feat/<ticket-id>-<description>`
- Bug fix branches: `fix/<description>` or `fix/<ticket-id>-<description>`
- Release branches: `release/<version>`
- Hotfix branches: `hotfix/<description>`
- Always branch from `main` unless told otherwise

## Pull Request Patterns

### Creating a PR
1. Push the feature branch
2. Create PR with descriptive title (conventional commit style)
3. Add description with: What changed, Why, How to test
4. Request reviewers if specified
5. Add labels if applicable

### PR Template
```
## What Changed
[Brief description]

## Why
[Motivation / issue reference]

## How to Test
[Steps to verify]

## Checklist
- [ ] Tests pass
- [ ] Documentation updated
- [ ] No breaking changes (or noted below)
```

### PR Review Workflow
- Approve with comments for minor suggestions
- Request changes for blocking issues
- Use inline comments for specific code feedback

## Issue Management

### Creating Issues
- Use descriptive titles
- Include reproduction steps for bugs
- Label appropriately: `bug`, `enhancement`, `documentation`
- Assign to relevant people

### Issue Templates
- Bug Report: Title, Description, Steps to Reproduce, Expected/Actual Behavior, Environment
- Feature Request: Title, Description, Use Case, Proposed Solution, Alternatives Considered

## GitHub Actions

### Workflow Basics
- Workflows live in `.github/workflows/`
- Use `on: push`, `on: pull_request`, `on: workflow_dispatch` triggers
- Pin action versions to specific SHAs or tags for security
- Use job-level `permissions` for least privilege

### Common Patterns
- CI: lint + test on every PR
- CD: deploy on merge to main
- Scheduled: dependency updates, security scans
- Manual: one-off deployments, data migrations

## Best Practices
- Never commit secrets — use GitHub Secrets
- Use branch protection rules on `main`
- Require PR reviews before merge
- Enable status checks (CI must pass)
- Use conventional commit messages
- Keep PRs small and focused (< 400 lines changed)
