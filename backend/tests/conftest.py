import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import app.models  # noqa: F401
from app.core.database import Base
from app.core.deps import get_db
from app.main import app


def _get_test_database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL", "sqlite:///:memory:")
    if "neon.tech" in url:
        raise RuntimeError("Refus d'exécuter les tests sur la base Neon.")
    return url


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    test_url = _get_test_database_url()
    connect_args = {"check_same_thread": False} if test_url.startswith("sqlite") else {}
    engine_kwargs = {"connect_args": connect_args}
    if test_url == "sqlite:///:memory:":
        engine_kwargs["poolclass"] = StaticPool

    engine = create_engine(test_url, **engine_kwargs)

    if test_url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _enable_sqlite_fk(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
