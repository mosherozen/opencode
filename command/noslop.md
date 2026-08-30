---
description: Removes AI code slop
agent: dev
---

Resolve and validate the comparison base before reviewing any diff:

```sh
CURRENT_BRANCH="$(git symbolic-ref --quiet --short HEAD)" || {
  printf '%s\n' 'noslop aborted: detached HEAD.' >&2
  exit 1
}
if [ "$CURRENT_BRANCH" = "main" ]; then
  printf '%s\n' 'noslop aborted: run this command from a topic branch, not main.' >&2
  exit 1
fi

if git remote get-url origin >/dev/null 2>&1; then
  git fetch --prune origin main
  git show-ref --verify --quiet refs/remotes/origin/main || {
    printf '%s\n' 'noslop aborted: origin/main does not exist.' >&2
    exit 1
  }
  BASE_REF=origin/main
elif git show-ref --verify --quiet refs/heads/main; then
  BASE_REF=main
else
  printf '%s\n' 'noslop aborted: no local or remote main branch exists.' >&2
  exit 1
fi

git merge-base "$BASE_REF" HEAD >/dev/null || {
  printf '%s\n' "noslop aborted: $BASE_REF and HEAD have no common ancestor." >&2
  exit 1
}
git diff "$BASE_REF"...HEAD
```

Review that branch diff and remove only AI-generated slop introduced by the branch. Preserve pre-existing code and unrelated working-tree changes.

This includes:

- Extra comments that a human wouldn't add or is inconsistent with the rest of the file.
- Unnecessary functions that exist in the standard library.
- Weird casting to get around type issues.
- Removal of tests to get around failing tests.
- Style that is inconsistent with the file.

Report at the end with only a 1-3 sentence summary of what you changed.
