---
description: Run a full OpenCode audit
subtask: true
---

Load skill{{ name: "opencode-audit" }} and run its complete workflow for this workspace.

Use `skills/opencode-audit/references/OPENCODE-AUDIT.md`, loaded through the skill, as the scoring authority. Do not substitute an ad hoc rubric.

## Repository-Specific Checks

In addition to the skill's project/global discovery:

- Inspect this repository's root `opencode.json`, `AGENTS.md`, `agent/`, `command/`, `skills/`, `plugin/`, and relevant `.github/workflows/`.
- Treat CI as the mechanical frontmatter/config validation layer: run or cite its existing checks rather than recreating them in the audit.
- Audit semantics that CI does not prove, including model/tool/permission quality, command safety, agent and skill references, MCP/plugin posture, portability, duplication, and stale configuration.
- Cite exact paths for every scored finding and do not invent missing files.

If the user provided focus areas in `$ARGUMENTS`, prioritize those categories but still score all categories.
