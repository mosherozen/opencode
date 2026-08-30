# Database Tests and CI

## Transaction-Isolated Database Tests

Prefer the same database engine as production for behavior that depends on SQL
dialect, constraints, or transaction semantics. An in-memory SQLite database is
appropriate only when those differences are irrelevant.

```python
from collections.abc import Generator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from myapp.models import Base, User


@pytest.fixture
def database_session() -> Generator[Session, None, None]:
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        yield session

    Base.metadata.drop_all(engine)
    engine.dispose()


def test_create_user_persists_fields(database_session: Session):
    user = User(name="Test User", email="test@example.com")
    database_session.add(user)
    database_session.commit()

    assert user.id is not None
    assert user.name == "Test User"
```

For suites against a shared service, wrap each test in a transaction and roll it
back, or provision an isolated schema/database per worker. Do not rely on test
order for cleanup.

## Constraint Tests

```python
from sqlalchemy.exc import IntegrityError


def test_user_email_must_be_unique(database_session: Session):
    database_session.add(
        User(name="First", email="same@example.com")
    )
    database_session.commit()

    database_session.add(
        User(name="Second", email="same@example.com")
    )

    with pytest.raises(IntegrityError):
        database_session.commit()

    database_session.rollback()
```

Assert the database-enforced behavior, then restore the session to a usable
state after an expected transaction failure.

## Integration Boundaries

Use integration tests for:

- ORM mappings and database constraints
- API request/response serialization
- message broker producers and consumers
- filesystem or object-store adapters
- service clients against a controlled fake or local service

Mock only boundaries that are unavailable, slow, destructive, or outside the
test contract. Keep a smaller number of real boundary tests for the adapter.

## CI Matrix

Use the repository's supported Python versions:

```yaml
name: Tests

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ["3.10", "3.11", "3.12"]

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: ${{ matrix.python-version }}
          cache: pip

      - name: Install project
        run: pip install -e ".[dev]"

      - name: Run tests
        run: pytest --cov=myapp --cov-report=xml

      - name: Upload coverage
        uses: codecov/codecov-action@v4
        with:
          files: ./coverage.xml
```

Adapt the install and test commands to the project's package manager. Do not add
`pytest-cov`, Codecov, or a version matrix unless the project intends to support
them.

## CI Reliability

- Pin action major versions and supported Python versions.
- Use service containers for real database integration when required.
- Wait for service readiness before starting tests.
- Split marker groups only when execution cost justifies it.
- Preserve failure output and test reports as artifacts where useful.
- Keep secrets out of fixtures, logs, and recorded HTTP responses.
- Run deterministic unit tests before slower integration and end-to-end groups.

## Database Checklist

- Choose a database engine that matches the behavior under test.
- Isolate schemas, transactions, and workers.
- Clean up connections and engines.
- Test constraints at the database boundary.
- Roll back after expected transaction failures.
- Avoid production credentials and shared production-like state.
