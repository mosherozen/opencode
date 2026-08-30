---
description: Check code quality and style issues across the codebase
agent: code-review
---

The user's arguments are available in `$ARGUMENTS`. If arguments specify a path or file pattern, limit the check accordingly.

## Instructions

1. Detect and use the target project's existing formatter, linter, and package-manager configuration. Do not assume OpenCode repository structure.

2. Analyze the requested scope for code quality issues:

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

   **Documentation Quality:**
   - Markdown syntax and formatting issues reported by the configured linter
   - Broken relative links when the project provides a link checker
   - Frontmatter syntax only when the target project defines it

3. Run configured checks through the project's existing scripts or toolchain (for example, `npm run lint`, `bun run lint`, `make lint`, or language-native equivalents). Do not download or install a linter merely to run this command.

4. Report findings grouped by severity and file.

## Guardrails

- For auto-fixable issues, suggest the fix but don't apply it without asking
- Focus on real issues, not style nitpicks
- Prioritize consistency over personal preference
- Leave OpenCode-specific config, command, agent, skill, MCP, and plugin validation to `/audit` and repository CI
