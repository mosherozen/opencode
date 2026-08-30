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
4. Run the dirty-tree check before fetching or changing refs:

   ```sh
   if [ -n "$(git status --porcelain=v1 --untracked-files=normal)" ]; then
     printf '%s\n' 'Branch creation aborted: commit or stash all tracked and untracked changes first.' >&2
     exit 1
   fi
   ```

5. Fetch and verify the base branch:

   ```sh
   git fetch --prune origin main
   git show-ref --verify --quiet refs/remotes/origin/main || {
     printf '%s\n' 'Branch creation aborted: origin/main does not exist.' >&2
     exit 1
   }
   ```

6. Store the final name in `BRANCH`, verify it is at most 60 characters, and validate it with:

   ```sh
   if [ "${#BRANCH}" -gt 60 ]; then
     printf '%s\n' 'Branch creation aborted: branch name exceeds 60 characters.' >&2
     exit 1
   fi
   printf '%s\n' "$BRANCH" | grep -Eq '^[a-z0-9]+([/-][a-z0-9]+)*$' || {
     printf '%s\n' 'Branch creation aborted: invalid branch name.' >&2
     exit 1
   }
   ```

7. Fail closed if the name already exists locally or remotely:

   ```sh
   if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
     printf '%s\n' "Branch creation aborted: local branch already exists: $BRANCH" >&2
     exit 1
   fi
   REMOTE_BRANCH="$(git ls-remote --heads origin "refs/heads/$BRANCH")" || exit 1
   if [ -n "$REMOTE_BRANCH" ]; then
     printf '%s\n' "Branch creation aborted: remote branch already exists: $BRANCH" >&2
     exit 1
   fi
   ```

8. Create and switch to the new branch: `git switch --create "$BRANCH" --track origin/main`
9. Report the new branch name and base commit.

## Guardrails

- Never create a branch if tracked, staged, or untracked changes are present
- Never reuse, reset, delete, or silently switch to an existing branch
- Branch names must be lowercase with hyphens
- Maximum branch name length: 60 characters
- Reject special characters, empty path segments, backticks, and shell metacharacters before executing
