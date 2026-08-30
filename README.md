# OpenCode Config

Version-controlled configuration for the [OpenCode](https://opencode.ai) installation at `~/.config/opencode`. This repository is the source of truth for how OpenCode routes requests and loads agents, skills, commands, plugins, and MCP servers.

## Structure

```text
agent/                  # 19 custom agent definitions
skills/                 # 14 reusable skills, each with SKILL.md
command/                # 14 slash-command definitions
plugin/                 # 1 local TypeScript plugin
opencode.json           # MCP configuration (Playwright, GitHub, Terraform, K8s, Docker, Image Create)
AGENTS.md               # Collaboration contract — rules every agent follows
package.json            # Bun metadata, scripts, and plugin API dependency
bun.lock                # Reproducible Bun dependency lockfile
.github/                # CI/CD workflows, PR template, issue templates, Dependabot
.editorconfig           # Editor formatting rules
.markdownlint.json      # Markdown linting config
generated-images/       # Ignored generated output; .gitkeep preserves the directory
scripts/                # Repository validation scripts
```

## Operating Model

This repo implements an AI company operating model:

- **Single entry point** — the orchestrator receives all requests and delegates to specialists
- **Documentation gates** — new projects require Design Doc and Deployment Guide before code
- **Critical review** — every solution is reviewed before delivery
- **Maximum parallelism** — work is split into smallest independent units and agents run concurrently
- **Optional business review** — run `/business-review` for cross-functional business input when needed
- **Conflict resolution** — disagreements escalate: Orchestrator → User
- **Best practices by default** — unless explicitly told "quick and dirty"

See `AGENTS.md` for the full collaboration contract.

## MCP Servers

| Server | Pin | Purpose and access |
| -------- | ----- | -------------------- |
| Playwright | `@playwright/mcp@0.0.79` | Browser automation and visual verification; it can act through any browser session available to OpenCode. |
| GitHub | `v1.10.1` + OCI digest | Local container with `repos`, `issues`, `pull_requests`, and `actions` toolsets. It receives `GITHUB_PERSONAL_ACCESS_TOKEN` at runtime; the token's scopes are the authorization boundary. |
| Terraform | `1.2.0` + registry digest | Public Terraform Registry assistance in a local container. The current configuration does not forward `TFE_TOKEN`, so HCP Terraform, Terraform Enterprise, and private registry access are not authenticated. |
| Kubernetes | `@strowk/mcp-k8s@0.6.1` | Kubernetes management using the user's available kubeconfig/current context; cluster permissions come from those credentials. |
| Docker | `mcp-server-docker==0.3.0` | Docker container, image, network, and volume operations through the user's Docker context. Treat it as host-impacting access, not a sandbox. |
| Image Create | `image-create-mcp@1.2.0` | OpenAI `gpt-image-1` generation. It receives `OPENAI_API_KEY` at runtime and writes ignored output under `generated-images/`. |

Secrets are referenced only through environment placeholders in `opencode.json`; no credential values belong in this repository. Export `GITHUB_PERSONAL_ACCESS_TOKEN` and `OPENAI_API_KEY` before starting OpenCode when those servers are needed. Supermemory authentication is performed with `/supermemory-login` and stored outside this repository under `~/.supermemory-opencode/`.

## Agents

| File | Role |
| ------ | ------ |
| `agent/orchestrator.md` | Router — delegates all work to the appropriate subagent |
| `agent/dev.md` | TDD feature implementation and bug fixing |
| `agent/bug-hunter.md` | Systematic root cause analysis |
| `agent/code-review.md` | Quality, security, and performance review |
| `agent/oracle.md` | Architecture, strategy, risk assessment, and best practices advisor |
| `agent/docs-architect.md` | Technical documentation authoring |
| `agent/ux.md` | UI/UX design and frontend development |
| `agent/librarian.md` | External research and documentation lookup |
| `agent/code-pattern-analyst.md` | Locate similar implementations and patterns |
| `agent/data-analyst.md` | Databricks-focused data analysis and insights |
| `agent/commit-message-writer.md` | Conventional commit message generation |
| `agent/fixup.md` | Git fixup and autosquash guidance |
| `agent/test-engineer.md` | Test strategy and test authoring |
| `agent/test-drop.md` | Identify and remove redundant tests |
| | **On-Demand: Business Agents** (invoked via `/business-review`) |
| `agent/ceo.md` | Chief Executive Officer — tie-breaker and ultimate decision-maker |
| `agent/cfo.md` | Chief Financial Officer — cost analysis, ROI, resource optimization |
| `agent/marketing.md` | Marketing Strategist — brand positioning, user messaging, go-to-market |
| `agent/competitive-analyst.md` | Competitive Analyst — market landscape and differentiation |
| `agent/biz-dev.md` | Business Development — partnerships, integrations, growth strategy |

OpenCode also provides built-in agents (`general`, `explore`) that are not defined in this repo.

Total: 19 custom + 2 built-in = 21 agents.

## Skills

| Folder | Purpose |
| -------- | --------- |
| `skills/conventional-commits/` | Conventional commit message format rules |
| `skills/find-skills/` | Discover and install agent skills |
| `skills/github/` | GitHub PR, issue, and Actions workflow patterns |
| `skills/gitlab/` | GitLab CI/CD pipeline patterns |
| `skills/golang-k8s-agent/` | Go + Kubernetes controller patterns (includes 5 reference files) |
| `skills/google-workspace/` | Google Workspace API integration (includes references + templates) |
| `skills/helm-expert/` | Helm chart development patterns (includes 9 reference files) |
| `skills/jira/` | Jira workflow guidance and tooling |
| `skills/opencode-audit/` | OpenCode config audit with 100-point rubric (includes `simplify-code` sub-skill) |
| `skills/playwright-visual-testing/` | Evidence-driven visual testing with Playwright MCP |
| `skills/prepare-commit-changes/` | Stage specific code hunks for selective commits |
| `skills/pyspark-databricks/` | PySpark ETL on Databricks |
| `skills/pytest-tests/` | Pytest testing patterns, fixtures, and TDD |
| `skills/terraform/` | Azure Infrastructure as Code with Terraform |

## Commands

| File | Trigger | What it does |
| ------ | --------- | ------------- |
| `command/gc.md` | `/gc` | Commit staged changes |
| `command/noslop.md` | `/noslop` | Remove AI code slop |
| `command/audit.md` | `/audit` | Run a full OpenCode configuration audit |
| `command/business-review.md` | `/business-review` | Optional cross-functional business review (CFO, Marketing, Competitive Analyst, Biz Dev) |
| `command/new-project.md` | `/new-project` | Start a new project with documentation gates |
| `command/supermemory-init.md` | `/supermemory-init` | Initialize persistent memory with codebase knowledge |
| `command/supermemory-login.md` | `/supermemory-login` | Authenticate with Supermemory via browser |
| `command/pr.md` | `/pr` | Create a pull request for the current branch |
| `command/branch.md` | `/branch` | Create a new feature/fix branch from main |
| `command/bug.md` | `/bug` | Investigate and file a GitHub issue for a bug |
| `command/security-scan.md` | `/security-scan` | Run a security scan on the codebase |
| `command/lint.md` | `/lint` | Check code quality and style issues |
| `command/deploy.md` | `/deploy` | Deploy to a target environment (local, k3s, azure) |
| `command/release.md` | `/release` | Create a versioned release with changelog |

## CI/CD

GitHub Actions workflows in `.github/workflows/`:

- **CI** (`ci.yml`) — Installs with Bun 1.3.14 and the frozen lockfile, validates config/frontmatter/skill names/agent references/local Markdown references, compiles the plugin, and runs blocking Markdown lint.
- **Release** (`release.yml`) — Generates a changelog from the previous reachable tag, including correct first-tag behavior, and creates a GitHub Release.

Dependabot keeps GitHub Actions and npm dependencies up to date weekly.

Third-party GitHub Actions are pinned to full commit SHAs, with release-tag comments beside each pin for maintainability.

## Reproducibility and Validation

Bun 1.3.14 is the sole package manager. Do not generate or commit npm, pnpm, or Yarn lockfiles.

From `~/.config/opencode`:

```bash
bun install --frozen-lockfile
bun run check
```

`bun run validate` checks JSON configuration, Bun/package consistency, frontmatter, skill name-directory equality, agent references, generated-image scaffolding, and resolvable local Markdown links. `bun run compile:plugin` verifies that Bun can compile the TypeScript plugin; it is a compilation check, not a standalone TypeScript type-check. Markdown lint is a separate blocking CI job.

## Deployment Targets

| Target | Details |
| -------- | --------- |
| **Local Mac** | Local development and testing |
| **K3s (Raspberry Pi 4)** | `k3s.rozen` (local) / `rozenhq.ddns.net:8000` (external). Registry: `k3s.rozen:5000`. Traefik path-based routing. |
| **Azure** | All infrastructure via Terraform. `az` CLI authenticated. |

## Plugin

- `plugin/notification.ts` — Officially typed OpenCode plugin that sends argument-safe desktop notifications when a session becomes idle.

## Usage Conventions

- OpenCode loads `agent/` and `skills/` on startup; restart after changes.
- Route explicitly by name (`@agent-name`) for deterministic behavior.
- Keep agent frontmatter accurate: `description`, `mode`, `tools`, and `permission` control capabilities.
- Skills should be scoped, reusable, and focused on one job.
- Read `AGENTS.md` for the collaboration contract every agent follows.

## Adding an Agent

1. Create `agent/<name>.md` with YAML frontmatter (see any existing agent for the template).
2. Define the agent's role, triggers, and constraints in the Markdown body.
3. Register the agent in the orchestrator capability map (`agent/orchestrator.md`).
4. Restart OpenCode.

## Adding a Skill

1. Create `skills/<skill-name>/SKILL.md` with frontmatter (`name`, `description`).
2. Add reference files or sub-skills in the same folder as needed.
3. Keep the skill narrowly focused and self-contained.

## Design Notes

- **Declarative capability model** — tools and permissions are typed in YAML frontmatter; behavior is described in prose. No imperative code for agent logic.
- **Clear ownership boundaries** — `agent/`, `skills/`, `command/`, and `plugin/` each own one concern.
- **Modular skills** encourage reuse and safe composition across agents.
- **Predictable structure** lowers onboarding time and reduces drift as the system scales.
