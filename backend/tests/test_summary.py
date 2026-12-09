"""Summary numbers and optional Alembic upgrade."""

from pathlib import Path

from app.seed import demo_login


def test_summary_counts(client, auth_header):
    client.post(
        "/api/items",
        headers=auth_header,
        json={
            "name": "Lente",
            "sku": "LENS-1",
            "category": "Óptica",
            "quantity": 1,
            "unit": "un",
            "location": "A",
            "min_quantity": 2,
            "unit_cost": 10,
        },
    )
    client.post(
        "/api/items",
        headers=auth_header,
        json={
            "name": "Cabo",
            "sku": "CAB-1",
            "category": "Eletrônicos",
            "quantity": 4,
            "unit": "un",
            "location": "B",
            "min_quantity": 1,
            "unit_cost": 5,
        },
    )
    lens = client.get("/api/items?q=LENS-1", headers=auth_header).json()["items"][0]
    client.post(
        "/api/tasks",
        headers=auth_header,
        json={"title": "Repor lente", "priority": "high", "status": "pending", "item_id": lens["id"]},
    )
    client.post(
        "/api/tasks",
        headers=auth_header,
        json={"title": "Feito", "status": "done", "priority": "low"},
    )

    summary = client.get("/api/summary", headers=auth_header)
    assert summary.status_code == 200
    body = summary.json()
    assert body["item_count"] == 2
    assert body["total_units"] == 5
    assert body["low_stock_count"] == 1
    assert body["inventory_value"] == 30
    assert body["open_tasks"] == 1
    assert body["tasks_by_status"]["done"] == 1
    assert body["tasks_by_status"]["pending"] == 1
    assert {row["category"] for row in body["items_by_category"]} == {"Óptica", "Eletrônicos"}
    assert body["low_stock_items"][0]["sku"] == "LENS-1"
    assert body["open_task_list"][0]["title"] == "Repor lente"


def test_seed_login(tmp_path, monkeypatch):
    database_path = tmp_path / "seed.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{database_path}")
    monkeypatch.setenv("JWT_SECRET", "test-secret-key-for-arca-suite!!")
    monkeypatch.setenv("SEED_ON_STARTUP", "true")

    from app.config import get_settings
    from app.database import reset_engine

    get_settings.cache_clear()
    reset_engine()
    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app()) as client:
        response = client.post(
            "/api/auth/login",
            json={"email": "demo@arca.local", "password": demo_login()},
        )
        assert response.status_code == 200
        token = response.json()["access_token"]
        items = client.get("/api/items", headers={"Authorization": f"Bearer {token}"}, params={"page_size": 20})
        assert items.json()["total"] == 14

    reset_engine()
    get_settings.cache_clear()
    with TestClient(create_app()) as client:
        again = client.post(
            "/api/auth/login",
            json={"email": "demo@arca.local", "password": demo_login()},
        )
        assert again.status_code == 200
        items = client.get(
            "/api/items",
            headers={"Authorization": f"Bearer {again.json()['access_token']}"},
            params={"page_size": 20},
        )
        assert items.json()["total"] == 14

    reset_engine()
    get_settings.cache_clear()


def test_alembic_upgrade_then_seed(tmp_path, monkeypatch):
    database_path = tmp_path / "migrated.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{database_path}")
    monkeypatch.setenv("JWT_SECRET", "test-secret-key-for-arca-suite!!")
    monkeypatch.setenv("SEED_ON_STARTUP", "true")

    from app.config import get_settings
    from app.database import reset_engine

    get_settings.cache_clear()
    reset_engine()

    from alembic import command
    from alembic.config import Config

    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(config, "head")

    from fastapi.testclient import TestClient

    from app.main import create_app

    with TestClient(create_app()) as client:
        response = client.post(
            "/api/auth/login",
            json={"email": "demo@arca.local", "password": demo_login()},
        )
        assert response.status_code == 200, response.text
        token = response.json()["access_token"]
        summary = client.get("/api/summary", headers={"Authorization": f"Bearer {token}"})
        assert summary.status_code == 200
        assert summary.json()["item_count"] == 14
        assert summary.json()["open_tasks"] == 7

    reset_engine()
    get_settings.cache_clear()
