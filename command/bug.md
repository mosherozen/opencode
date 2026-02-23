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
3. Create the GitHub issue: `gh issue create --title "<title>" --body "<body>" --label "bug"`
4. Report the issue URL and investigation summary to the user

## Guardrails
- Always investigate before filing — don't create issues for non-bugs
- Include root cause analysis in every bug report
- Label appropriately based on severity
