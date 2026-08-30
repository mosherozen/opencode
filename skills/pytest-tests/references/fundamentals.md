# Pytest Fundamentals

## Basic Behavior Test

```python
def add(left: int, right: int) -> int:
    return left + right


def test_add_returns_sum():
    result = add(2, 3)

    assert result == 5
```

Use type-appropriate assertions and include the expected behavior in the test
name. Multiple assertions are appropriate when they verify one behavior.

## Exceptions

```python
import pytest


def divide(left: float, right: float) -> float:
    if right == 0:
        raise ZeroDivisionError("division by zero")
    return left / right


def test_divide_rejects_zero_denominator():
    with pytest.raises(ZeroDivisionError, match="division by zero"):
        divide(5, 0)
```

Assert the exception type and, when the message is part of the contract, a
stable message fragment.

## Fixtures and Cleanup

```python
from collections.abc import Generator

import pytest


class Database:
    def __init__(self, connection_string: str) -> None:
        self.connection_string = connection_string
        self.connected = False

    def connect(self) -> None:
        self.connected = True

    def disconnect(self) -> None:
        self.connected = False


@pytest.fixture
def database() -> Generator[Database, None, None]:
    connection = Database("sqlite:///:memory:")
    connection.connect()
    yield connection
    connection.disconnect()


def test_database_fixture_is_connected(database: Database):
    assert database.connected is True
```

Code before `yield` is setup; code after it is teardown. Use the narrowest
fixture scope that meets the cost and isolation requirements:

| Scope | Lifetime |
| --- | --- |
| `function` | New fixture for each test |
| `class` | Shared within one test class |
| `module` | Shared within one module |
| `package` | Shared within one package |
| `session` | Shared across the test run |

Do not use broad scopes for mutable state unless every consumer resets it.

## Parametrization

```python
import pytest


@pytest.mark.parametrize(
    ("email", "expected"),
    [
        pytest.param("user@example.com", True, id="standard"),
        pytest.param("invalid.email", False, id="missing-at"),
        pytest.param("user@domain", False, id="missing-suffix"),
        pytest.param("", False, id="empty"),
    ],
)
def test_email_validation(email: str, expected: bool):
    assert is_valid_email(email) is expected
```

Parametrize cases that exercise the same behavior and assertion shape. Split
cases into separate tests when their setup, failure meaning, or expected
behavior differs materially.

Parametrized fixtures are useful when every test must run against the same
backend matrix:

```python
@pytest.fixture(params=["sqlite", "postgresql"])
def database_backend(request: pytest.FixtureRequest) -> str:
    return str(request.param)
```

## Mocking External Calls

```python
from unittest.mock import Mock, patch

import requests


class ApiClient:
    def __init__(self, base_url: str) -> None:
        self.base_url = base_url

    def get_user(self, user_id: int) -> dict[str, object]:
        response = requests.get(f"{self.base_url}/users/{user_id}")
        response.raise_for_status()
        return response.json()


def test_get_user_returns_decoded_response():
    response = Mock()
    response.json.return_value = {"id": 1, "name": "Ada"}
    response.raise_for_status.return_value = None

    with patch("module_under_test.requests.get", return_value=response) as get:
        user = ApiClient("https://api.example.com").get_user(1)

    assert user == {"id": 1, "name": "Ada"}
    get.assert_called_once_with("https://api.example.com/users/1")
```

Replace `module_under_test` with the module where `requests` is looked up.
Patching `requests.get` globally can miss local imports or affect unrelated
tests.

Assert relevant call arguments, not every incidental mock interaction.

## Mocking Failures

```python
def test_get_user_propagates_http_error():
    response = Mock()
    response.raise_for_status.side_effect = requests.HTTPError("404")

    with patch("module_under_test.requests.get", return_value=response):
        with pytest.raises(requests.HTTPError, match="404"):
            ApiClient("https://api.example.com").get_user(999)
```

## Monkeypatch

Use `monkeypatch` for environment variables and attributes that pytest should
restore automatically:

```python
import os


def database_url() -> str:
    return os.environ.get("DATABASE_URL", "sqlite:///:memory:")


def test_database_url_reads_environment(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://localhost/test")

    assert database_url() == "postgresql://localhost/test"


def test_database_url_uses_default(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)

    assert database_url() == "sqlite:///:memory:"
```

## Choosing Test Doubles

| Double | Use |
| --- | --- |
| Real object | Default when cheap and deterministic |
| Fake | In-memory implementation with meaningful behavior |
| Stub | Supplies a fixed response |
| Mock | Verifies a collaboration or call |
| Spy | Wraps a real implementation while recording calls |

Avoid `MagicMock` when a small fake or typed object makes the test clearer.
