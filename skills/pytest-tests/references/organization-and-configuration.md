# Test Organization and Configuration

## Suggested Layout

Adapt to the repository rather than creating layers that do not exist:

```text
tests/
├── conftest.py
├── unit/
│   ├── test_models.py
│   └── test_utils.py
├── integration/
│   ├── test_api.py
│   └── test_database.py
└── e2e/
    └── test_workflows.py
```

Unit tests should remain fast and isolated. Integration tests may use real
component boundaries. End-to-end tests exercise complete workflows and should
be fewer.

## Naming

Good names describe the condition and expected behavior:

```python
def test_user_creation_accepts_valid_data():
    ...


def test_login_rejects_invalid_password():
    ...


def test_api_returns_404_for_missing_resource():
    ...
```

Avoid `test_1`, `test_function`, and names that reveal only the implementation
being called.

## Markers

Declare custom markers before using them:

```python
import os

import pytest


@pytest.mark.slow
def test_large_import():
    ...


@pytest.mark.integration
def test_database_round_trip():
    ...


@pytest.mark.skipif(os.name == "nt", reason="Unix-only behavior")
def test_unix_socket():
    ...


@pytest.mark.xfail(
    reason="Tracked by issue PROJ-123",
    strict=True,
)
def test_known_regression():
    ...
```

Run marker selections explicitly:

```bash
pytest -m slow
pytest -m "not slow"
pytest -m integration
```

Use `strict=True` for expected failures when an unexpected pass should force
cleanup. A marker is not a substitute for fixing an untracked failure.

## Coverage

With an existing `pytest-cov` setup:

```bash
pytest --cov=myapp --cov-report=term-missing tests/
pytest --cov=myapp --cov-report=html tests/
pytest --cov=myapp --cov-fail-under=80 tests/
```

Use the repository's established threshold. Investigate uncovered branches that
represent meaningful behavior; do not add assertions solely to inflate a
percentage.

## `pyproject.toml`

Prefer the project's existing configuration format:

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = ["test_*.py"]
addopts = [
  "-v",
  "--strict-markers",
  "--tb=short",
]
markers = [
  "slow: long-running tests",
  "integration: tests crossing component boundaries",
  "unit: isolated unit tests",
  "e2e: complete workflow tests",
]

[tool.coverage.run]
source = ["myapp"]
omit = ["*/tests/*", "*/migrations/*"]

[tool.coverage.report]
exclude_lines = [
  "pragma: no cover",
  "raise NotImplementedError",
]
```

## `pytest.ini`

Use this only when the repository does not configure pytest in
`pyproject.toml`:

```ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*
addopts =
    -v
    --strict-markers
    --tb=short
markers =
    slow: long-running tests
    integration: tests crossing component boundaries
    unit: isolated unit tests
    e2e: complete workflow tests
```

Do not maintain duplicate settings in both files.

## Collection and Selection

```bash
pytest --collect-only -q
pytest tests/unit/test_models.py -q
pytest tests/unit/test_models.py::test_user_creation_accepts_valid_data -q
pytest -k "login and not slow"
pytest --maxfail=1
```

Use the smallest selector that exercises the changed behavior, then expand to
the related module or marker group.

## Configuration Checklist

- Follow the existing test layout and package manager.
- Declare every custom marker and enable strict marker checking.
- Keep one source of pytest configuration.
- Separate unit, integration, and end-to-end tests by actual behavior and cost.
- Make skips and expected failures explicit, strict, and traceable.
- Keep coverage configuration aligned with importable application packages.
