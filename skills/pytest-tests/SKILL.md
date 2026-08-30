---
name: pytest-tests
description: Use when writing, organizing, or debugging Python tests with pytest, including fixtures, parametrization, mocks, async tests, property tests, database tests, coverage, or CI configuration.
---

# Pytest Tests

Build behavior-focused tests that are isolated, deterministic, and easy to
diagnose. Match the repository's existing test layout and plugins before adding
new conventions.

## Core Workflow

1. Define the observable behavior and failure mode.
2. Write the smallest test that fails for the intended reason.
3. Implement or repair the behavior.
4. Run the narrow test selection.
5. Refactor duplication into fixtures or parametrization only when it improves
   readability.
6. Run the related test module and any configured coverage or marker checks.

Use Arrange-Act-Assert where it clarifies the test. Prefer descriptive names
such as `test_login_rejects_expired_token` over generic names.

## Routing

Load only the reference needed for the task:

| Topic | Reference |
| --- | --- |
| Basic tests, exceptions, fixtures, parametrization, mocks, monkeypatch | [references/fundamentals.md](references/fundamentals.md) |
| Async tests, temporary paths, `conftest.py`, property-based testing | [references/advanced-patterns.md](references/advanced-patterns.md) |
| Test layout, naming, markers, coverage, `pytest.ini`, `pyproject.toml` | [references/organization-and-configuration.md](references/organization-and-configuration.md) |
| Database isolation, integration tests, and CI execution | [references/database-and-ci.md](references/database-and-ci.md) |

## Guardrails

- Test public behavior rather than implementation details.
- Keep tests independent; do not rely on execution order or leaked state.
- Patch where a dependency is looked up, not where it was originally defined.
- Prefer real value objects over deep mock graphs.
- Use `tmp_path` for pytest-managed filesystem isolation.
- Use async fixtures and the async plugin mode supported by the repository.
- Treat coverage as a signal for missing behavior, not a target to game.
- Never mark a failing test `skip` or `xfail` without a documented, tracked
  reason.
- Do not add pytest plugins until the project needs them and dependency changes
  are approved.

## Quick Commands

```bash
pytest tests/test_module.py::test_behavior -q
pytest tests/test_module.py -q
pytest -m "not slow"
pytest --maxfail=1
```

Use the project's package manager and existing test command when one is defined.
