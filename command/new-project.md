---
description: Start a new project with documentation gates and full lifecycle
agent: orchestrator
---

Start a new project. Follow the operating model pipeline:

## Phase 1: Documentation Gates

Create these documents before any code is written. Launch authors in parallel:

1. **Design Doc**
   - Owner: @oracle + @docs-architect
   - Architecture, system components, data flow, technology choices, APIs, data models, key decisions

2. **Deployment Guide**
   - Owner: @dev + @docs-architect
   - Deployment targets, CI/CD, Terraform (if Azure), rollback procedures, monitoring, alerting

Store all documents in `docs/` at the project root.

Run `/business-review` if you want cross-functional business input before proceeding.

## Phase 2: Implementation

Only after documentation is complete:

1. Break the work into the smallest independent tasks
2. Launch as many @dev agents in parallel as possible
3. Have @ux handle all UI work concurrently
4. Run @test-engineer in parallel to write tests

## Phase 3: Review & Delivery

1. @code-review — review all implementations
2. @test-engineer — run all tests
3. `/security-scan` — run a security scan on all new code
4. Visual verification via Playwright (mandatory for any UI work)
5. Present final delivery summary

If the user provided a project description in `$ARGUMENTS`, use it as the starting point for the Design Doc.
