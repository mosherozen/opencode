---
description: Check code quality and style issues across the codebase
agent: code-review
---

The user's arguments are available in `$ARGUMENTS`. If arguments specify a path or file pattern, limit the check accordingly.

## Instructions

1. Analyze the codebase for code quality issues:

   **Style & Formatting:**
   - Consistent indentation (check .editorconfig if present)
   - Consistent naming conventions (camelCase, PascalCase, kebab-case as appropriate)
   - Line length violations
   - Trailing whitespace
   - Missing newline at end of file

   **Code Quality:**
   - Unused imports and variables
   - Dead code (unreachable code, unused functions)
   - Overly complex functions (cyclomatic complexity)
   - Missing error handling
   - TODO/FIXME/HACK comments that need attention
   - Inconsistent patterns across similar files

   **Markdown Quality (for this repo specifically):**
   - Broken internal links between agent/skill/command files
   - Inconsistent frontmatter format across agents
   - Missing required frontmatter fields
   - References to non-existent agents or commands

2. If a linter is configured (eslint, prettier, etc.), run it:
   - `npx eslint .` or equivalent
   - `npx prettier --check .` or equivalent

3. Report findings grouped by severity and file.

## Guardrails
- For auto-fixable issues, suggest the fix but don't apply it without asking
- Focus on real issues, not style nitpicks
- Prioritize consistency over personal preference
