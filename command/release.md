---
description: Create a versioned release with changelog and git tag
agent: dev
---

The user's arguments are available in `$ARGUMENTS`. Parse the version bump type (patch, minor, major) from the arguments.

Load skill{{ name: "github" }} for release workflow patterns.

## Instructions

1. Determine the release version:
   - Check the latest git tag: `git tag --sort=-v:refname | head -1`
   - If no tags exist, start at v1.0.0
   - Parse the user's intent for version bump type:
     - `patch` (default): bug fixes, minor changes -> v1.0.X
     - `minor`: new features, non-breaking -> v1.X.0
     - `major`: breaking changes -> vX.0.0
   - Calculate the new version

2. Generate a changelog:
   - Get commits since last tag: `git log <last-tag>..HEAD --oneline`
   - Group by conventional commit type:
     - Features (feat:)
     - Bug Fixes (fix:)
     - Documentation (docs:)
     - Other (refactor:, chore:, etc.)
   - Format as markdown

3. Create the release:
   - Create an annotated git tag: `git tag -a v<version> -m "Release v<version>"`
   - Push the tag: `git push origin v<version>`
   - Create a GitHub release: `gh release create v<version> --title "v<version>" --notes "<changelog>"`

4. Report:
   - New version number
   - Changelog summary
   - Release URL

## Guardrails
- Never create a release from a dirty working tree
- Never skip the changelog — every release must document what changed
- Follow SemVer strictly
- Annotated tags only (not lightweight)
