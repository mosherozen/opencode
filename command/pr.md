---
description: Create a pull request for the current branch
agent: dev
---

Load skill{{ name: "github" }} for PR best practices and patterns.

Create a pull request for the current branch against `main`.

## Instructions

1. Check the current branch name and ensure it's not `main`
2. Check git status — if there are uncommitted changes, warn the user
3. Get the diff between current branch and `main`: `git diff main...HEAD`
4. If no diff, tell the user there's nothing to PR
5. Generate a PR title using conventional commit format based on the changes
6. Generate a PR body with: What Changed, Why (infer from commits), How to Test
7. Push the branch if not already pushed: `git push -u origin <branch>`
8. Create the PR using `gh pr create --title "<title>" --body "<body>"`
9. Report the PR URL back to the user

## Guardrails
- Never create a PR from main to main
- Never force push
- If the branch has no commits beyond main, abort with a clear message
