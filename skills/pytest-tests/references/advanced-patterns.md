# Advanced Pytest Patterns

## Async Tests

Use the async plugin already configured by the project. With
`pytest-asyncio`:

```python
import asyncio

import pytest


async def fetch_data(url: str) -> dict[str, str]:
    await asyncio.sleep(0)
    return {"url": url, "data": "result"}


@pytest.mark.asyncio
async def test_fetch_data_returns_url():
    result = await fetch_data("https://api.example.com")

    assert result == {
        "url": "https://api.example.com",
        "data": "result",
    }


@pytest.mark.asyncio
async def test_fetch_data_handles_concurrent_requests():
    urls = ["url-1", "url-2", "url-3"]

    results = await asyncio.gather(*(fetch_data(url) for url in urls))

    assert [result["url"] for result in results] == urls
```

Async fixture syntax and loop ownership depend on the installed plugin version
and mode. Follow the repository's configuration rather than mixing
`pytest-asyncio`, AnyIO, and custom event-loop fixtures.

## Filesystem Tests

Use pytest's `tmp_path` fixture:

```python
from pathlib import Path


def save_data(path: Path, data: str) -> None:
    path.write_text(data, encoding="utf-8")


def load_data(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def test_save_data_round_trips(tmp_path: Path):
    path = tmp_path / "data.txt"

    save_data(path, "Hello")

    assert path.exists()
    assert load_data(path) == "Hello"
```

`tmp_path` gives each test an isolated `Path` and lets pytest manage cleanup.
Use `tmp_path_factory` only when an expensive immutable artifact can be shared
safely.

## Shared Fixtures in `conftest.py`

```python
# tests/conftest.py
import pytest


@pytest.fixture
def sample_user() -> dict[str, object]:
    return {
        "id": 1,
        "name": "Test User",
        "email": "test@example.com",
    }


@pytest.fixture(autouse=True)
def reset_feature_flags(feature_flags):
    original = feature_flags.copy()
    yield
    feature_flags.clear()
    feature_flags.update(original)
```

Place a fixture in the nearest `conftest.py` shared by its consumers. Avoid a
root-level fixture catalog for helpers used by one module. Use `autouse` only
for invariants every test in that scope requires.

## Property-Based Testing

Use Hypothesis when properties cover a large input space more effectively than
hand-picked examples:

```python
from hypothesis import given
from hypothesis import strategies as st


def reverse(value: str) -> str:
    return value[::-1]


@given(st.text())
def test_reversing_twice_returns_original(value: str):
    assert reverse(reverse(value)) == value


@given(st.lists(st.integers()))
def test_sorted_result_is_ordered(values: list[int]):
    result = sorted(values)

    assert len(result) == len(values)
    assert all(
        left <= right
        for left, right in zip(result, result[1:])
    )
```

Useful properties include:

- round trips preserve a value
- normalization is idempotent
- sorting preserves membership and order
- serialization and parsing are inverses for supported values
- operations obey domain invariants

Keep discovered examples reproducible by preserving the project's Hypothesis
settings and seed output in failure reports.

## Fuzz and Boundary Inputs

Parametrize known boundaries and use property tests for broad exploration:

```python
@pytest.mark.parametrize(
    "value",
    [0, 1, -1, 2**31 - 1, -(2**31)],
)
def test_encode_integer_boundaries(value: int):
    assert decode(encode(value)) == value
```

Do not replace a clear regression example with a broad property test. Keep the
specific case that previously failed.

## Advanced Pattern Checklist

- Confirm the required plugin is already installed and configured.
- Keep async resources inside the owning loop and fixture scope.
- Use pytest-managed paths for file tests.
- Place fixtures close to consumers.
- Use property tests for invariants, not for vague random coverage.
- Preserve minimal regression examples alongside generalized properties.
