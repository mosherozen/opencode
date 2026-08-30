---
description: Create a pull request for the current branch
agent: dev
---

Load skill{{ name: "github" }} for PR best practices and patterns.

Create a pull request for the current branch against `main`.

## Instructions

1. Resolve the current branch and comparison base before inspecting changes:

   ```sh
   BRANCH="$(git symbolic-ref --quiet --short HEAD)" || {
     printf '%s\n' 'PR creation aborted: detached HEAD.' >&2
     exit 1
   }
   if [ "$BRANCH" = "main" ]; then
     printf '%s\n' 'PR creation aborted: the current branch is main.' >&2
     exit 1
   fi

   BASE_REF=
   if git remote get-url origin >/dev/null 2>&1; then
     REMOTE_MAIN="$(git ls-remote --heads origin refs/heads/main)" || {
       printf '%s\n' 'PR creation aborted: unable to query origin/main.' >&2
       exit 1
     }
     if [ -n "$REMOTE_MAIN" ]; then
       git fetch --prune origin '+refs/heads/main:refs/remotes/origin/main'
       git show-ref --verify --quiet refs/remotes/origin/main || {
         printf '%s\n' 'PR creation aborted: origin/main was not fetched.' >&2
         exit 1
       }
       BASE_REF=origin/main
     fi
   fi
   if [ -z "$BASE_REF" ] && git show-ref --verify --quiet refs/heads/main; then
     BASE_REF=main
   fi
   if [ -z "$BASE_REF" ]; then
     printf '%s\n' 'PR creation aborted: neither origin/main nor local main exists.' >&2
     exit 1
   fi
   git merge-base "$BASE_REF" HEAD >/dev/null || {
     printf '%s\n' "PR creation aborted: $BASE_REF and HEAD have no common ancestor." >&2
     exit 1
   }
   ```

2. Check git status — if there are uncommitted changes, warn the user
3. Get the diff with `git diff "$BASE_REF"...HEAD`.
4. If `git diff --quiet "$BASE_REF"...HEAD` succeeds, tell the user there is nothing to PR and abort.
5. Generate a PR title using conventional commit format based on the changes
6. Generate a PR body with: What Changed, Why (infer from commits), How to Test
7. Push the branch if not already pushed: `git push --set-upstream origin "$BRANCH"`
8. Follow the GitHub skill's safe text-handling rules. Run PR creation as one shell block:

   ```sh
   umask 077
   BODY_FILE="$(mktemp "${TMPDIR:-.}/opencode-pr-body.XXXXXX")" || exit 1
   trap 'rm -f -- "$BODY_FILE"' EXIT HUP INT TERM
   printf '%s\n' "$BODY" >"$BODY_FILE"
   gh pr create --base main --head "$BRANCH" --title "$TITLE" --body-file "$BODY_FILE"
   ```

9. Report the PR URL back to the user

## Guardrails

- Never create a PR from main to main
- Never force push
- If the branch has no commits beyond main, abort with a clear message
- Never interpolate generated text into command syntax, filenames, or format strings
