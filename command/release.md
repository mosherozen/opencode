---
description: Create a versioned release with changelog and git tag
agent: dev
---

The user's arguments are available in `$ARGUMENTS`. Parse the version bump type (patch, minor, major) from the arguments.

Load skill{{ name: "github" }} for release workflow patterns.

## Instructions

1. Run the release preflight as one shell block:

   ```sh
   if [ -n "$(git status --porcelain=v1 --untracked-files=normal)" ]; then
     printf '%s\n' 'Release aborted: the working tree is not clean.' >&2
     exit 1
   fi
   BRANCH="$(git symbolic-ref --quiet --short HEAD)" || {
     printf '%s\n' 'Release aborted: detached HEAD.' >&2
     exit 1
   }
   if [ "$BRANCH" != "main" ]; then
     printf '%s\n' "Release aborted: releases must be cut from main, not $BRANCH." >&2
     exit 1
   fi
   git fetch --prune --tags origin '+refs/heads/main:refs/remotes/origin/main'
   git show-ref --verify --quiet refs/remotes/origin/main || {
     printf '%s\n' 'Release aborted: origin/main does not exist.' >&2
     exit 1
   }
   if [ "$(git rev-parse HEAD)" != "$(git rev-parse refs/remotes/origin/main)" ]; then
     printf '%s\n' 'Release aborted: local main must exactly match origin/main.' >&2
     exit 1
   fi
   gh auth status
   ```

2. Determine the release version:
   - Check the latest strict SemVer tag:

     ```sh
     LAST_TAG="$(git tag --list --sort=-v:refname |
       grep -E '^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' |
       sed -n '1p')"
     ```

   - If no tags exist, start at v1.0.0
   - Parse the user's intent for version bump type:
     - `patch` (default): bug fixes, minor changes -> v1.0.X
     - `minor`: new features, non-breaking -> v1.X.0
     - `major`: breaking changes -> vX.0.0
   - Calculate the new version, store it in `TAG`, and require strict `vMAJOR.MINOR.PATCH` format:

     ```sh
     printf '%s\n' "$TAG" |
       grep -Eq '^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' || {
       printf '%s\n' 'Release aborted: invalid SemVer tag.' >&2
       exit 1
     }
     ```

   - Verify that the tag is unused both locally and remotely:

     ```sh
     if git show-ref --verify --quiet "refs/tags/$TAG"; then
       printf '%s\n' "Release aborted: local tag already exists: $TAG" >&2
       exit 1
     fi
     REMOTE_TAGS="$(git ls-remote --tags origin "refs/tags/$TAG" "refs/tags/$TAG^{}")" || exit 1
     if [ -n "$REMOTE_TAGS" ]; then
       printf '%s\n' "Release aborted: remote tag already exists: $TAG" >&2
       exit 1
     fi
     ```

3. Generate a changelog:
   - Get commits since the last tag with `git log "${LAST_TAG}..HEAD" --oneline`; for the first release, use `git log HEAD --oneline`.
   - Group by conventional commit type:
     - Features (feat:)
     - Bug Fixes (fix:)
     - Documentation (docs:)
     - Other (refactor:, chore:, etc.)
   - Format the proposed markdown as `CHANGELOG`, but do not create a notes file yet.

4. Show the exact tag, commit SHA, changelog, release mechanism, and recovery steps. Require explicit human confirmation before creating or pushing the tag.

5. After confirmation, use exactly one release path:
   - If a tag-triggered workflow creates GitHub releases, do not create a temporary notes file or call `gh release create`. Create and push the annotated tag, wait for the workflow non-interactively, and verify with `gh release view "$TAG"`.
   - If no release automation exists, run the notes generation, tag creation, push, and release creation in one uninterrupted shell block so the variables and cleanup trap remain active:

     ```sh
     umask 077
     NOTES_FILE="$(mktemp "${TMPDIR:-.}/opencode-release-notes.XXXXXX")" || exit 1
     trap 'rm -f -- "$NOTES_FILE"' EXIT HUP INT TERM
     printf '%s\n' "$CHANGELOG" >"$NOTES_FILE"
     git tag --annotate "$TAG" --message "Release $TAG"
     git push origin "refs/tags/$TAG"
     gh release create "$TAG" --verify-tag --title "$TAG" --notes-file "$NOTES_FILE"
     ```

   - Never race a tag-triggered release workflow with a second `gh release create`.

6. Report:
   - New version number
   - Changelog summary
   - Release URL
   - Tag commit and automation/manual release result

## Guardrails

- Never create a release from a dirty tree, detached HEAD, non-main branch, or a local main that differs from origin/main
- Never skip the changelog — every release must document what changed
- Follow SemVer strictly
- Annotated tags only (not lightweight)
- Never reuse a local or remote tag
- Never interpolate changelog text into command syntax, filenames, or format strings
- If tag publication succeeds but release creation fails, report the partial state and recovery command; do not delete or replace the published tag automatically
