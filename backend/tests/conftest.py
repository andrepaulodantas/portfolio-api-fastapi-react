"""API test fixtures. Each test gets its own SQLite file and no seed data."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{database_path}")
    monkeypatch.setenv("JWT_SECRET", "test-secret-key-for-arca-suite!!")
    monkeypatch.setenv("JWT_EXPIRE_MINUTES", "60")
    monkeypatch.setenv("SEED_ON_STARTUP", "false")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")

    from app.config import get_settings
    from app.database import reset_engine

    get_settings.cache_clear()
    reset_engine()

    from app.main import create_app

    application = create_app()
    with TestClient(application) as test_client:
        yield test_client

    reset_engine()
    get_settings.cache_clear()


@pytest.fixture()
def auth_header(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "qa@arca.local",
            "full_name": "QA Arca",
            "password": "senha-forte",
        },
    )
    assert response.status_code == 201, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
