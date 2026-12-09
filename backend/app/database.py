"""SQLAlchemy engine and session. The engine is created on first use."""

from collections.abc import Iterator

from sqlalchemy import event
from sqlmodel import Session, create_engine

from app.config import get_settings

_engine = None


def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def get_engine():
    global _engine
    if _engine is None:
        settings = get_settings()
        connect_args: dict = {}
        is_sqlite = settings.database_url.startswith("sqlite")
        if is_sqlite:
            connect_args["check_same_thread"] = False
        _engine = create_engine(settings.database_url, connect_args=connect_args)
        if is_sqlite:
            event.listen(_engine, "connect", _enable_sqlite_foreign_keys)
    return _engine


def reset_engine() -> None:
    """Drop the cached engine. Used by tests that point at a fresh database."""
    global _engine
    if _engine is not None:
        _engine.dispose()
    _engine = None


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session
