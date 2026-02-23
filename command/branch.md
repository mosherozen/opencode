---
description: Create a new feature or fix branch from main
agent: dev
---

Create a new git branch from `main` based on the user's intent from `$ARGUMENTS`.

## Instructions

1. Parse the user's intent from the command arguments
2. Determine the branch type:
   - If fixing a bug → `fix/<description>`
   - If adding a feature → `feat/<description>`
   - If documentation → `docs/<description>`
   - If refactoring → `refactor/<description>`
3. Sanitize the description: lowercase, hyphens instead of spaces, no special chars
4. Ensure main is up to date: `git fetch origin main`
5. Create and switch to the new branch: `git checkout -b <branch-name> origin/main`
6. Report the new branch name

## Guardrails
- Never create a branch if there are uncommitted changes (warn the user to commit or stash first)
- Branch names must be lowercase with hyphens
- Maximum branch name length: 60 characters
