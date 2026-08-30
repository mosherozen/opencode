---
name: playwright-visual-testing
description: Use when adding or debugging Playwright screenshot comparisons, visual regression baselines, responsive or cross-browser snapshots, component-state captures, or visual-test CI.
---

# Playwright Visual Testing

Use Playwright visual assertions to detect unintended changes in rendered UI.
Keep functional, accessibility, and performance assertions separate unless the
same setup is needed for the screenshot.

## Choose the Test

| Need | Approach |
| --- | --- |
| Full page or stable region changed unexpectedly | Visual regression assertion |
| Layout must adapt at breakpoints | Responsive viewport matrix |
| Browser engines must render acceptably | Per-project browser baselines |
| Component variants or interaction states | Element screenshots |
| Business logic or API behavior | Functional test, not a screenshot |
| WCAG or screen-reader behavior | Accessibility assertions, optionally paired with focus-state screenshots |

Avoid screenshot assertions for timestamps, random values, live feeds, and
frequently changing content unless those regions can be deterministically
replaced or masked.

## Routing

Load only the reference needed for the task:

| Topic | Reference |
| --- | --- |
| Basic screenshots, responsive/browser matrices, interactions, accessibility, stabilization | [references/core-patterns.md](references/core-patterns.md) |
| Component variants, forms, modals, hover/focus/disabled/loading states | [references/component-patterns.md](references/component-patterns.md) |
| Playwright configuration, baselines, dynamic content, performance, debugging | [references/configuration-and-baselines.md](references/configuration-and-baselines.md) |
| GitHub Actions, artifact capture, Docker consistency, baseline update policy | [references/ci-and-containers.md](references/ci-and-containers.md) |

## Workflow

1. Identify the smallest stable page region that proves the visual behavior.
2. Make data, fonts, animations, viewport, locale, color scheme, and browser
   deterministic.
3. Capture the first baseline only after reviewing the rendered state.
4. Run the comparison in the same browser project and operating environment.
5. On failure, inspect the actual, expected, and diff images before deciding
   whether the UI or baseline should change.
6. Update baselines only for an intentional, reviewed visual change.

## Guardrails

- Prefer locator screenshots over full-page screenshots when a component is the
  actual contract.
- Use web-first assertions or explicit application signals; avoid arbitrary
  sleeps as the primary stabilization strategy.
- Disable or finish animations before capture.
- Wait for fonts and relevant data, not blindly for all network traffic.
- Mask only content whose appearance is outside the test contract.
- Keep separate baselines per browser, viewport, and platform where rendering
  differs.
- Never auto-commit newly generated baselines from an unreviewed CI run.
