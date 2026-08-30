---
description: Create a GitHub issue for a bug report
agent: dev
---

Load skill{{ name: "github" }} for issue creation patterns.

Investigate a bug the user describes and file a structured GitHub issue.

## Instructions

1. Use @bug-hunter to investigate the bug the user describes:
   - Search the codebase for relevant code
   - Identify the likely root cause
   - Determine severity (critical, high, medium, low)
2. Based on investigation findings, create a structured bug report:
   - Title: Clear, concise description of the bug
   - Description: What's happening and why
   - Steps to Reproduce: Based on investigation
   - Expected vs Actual Behavior
   - Root Cause Analysis: What the investigation found
   - Suggested Fix: Direction for resolution
3. Follow the GitHub skill's safe text-handling rules. Run the issue creation as one shell block:

   ```sh
   umask 077
   BODY_FILE="$(mktemp "${TMPDIR:-.}/opencode-issue-body.XXXXXX")" || exit 1
   trap 'rm -f -- "$BODY_FILE"' EXIT HUP INT TERM
   printf '%s\n' "$BODY" >"$BODY_FILE"
   gh issue create --title "$TITLE" --body-file "$BODY_FILE" --label "bug"
   ```

4. Report the issue URL and investigation summary to the user

## Guardrails

- Always investigate before filing — don't create issues for non-bugs
- Include root cause analysis in every bug report
- Label appropriately based on severity
- Never interpolate user-generated text into command syntax, filenames, or format strings
