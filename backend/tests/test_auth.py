"""Authentication and health checks."""


def test_health_and_root(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["docs"] == "/docs"


def test_openapi_lists_inventory_routes(client):
    document = client.get("/openapi.json")
    assert document.status_code == 200
    paths = document.json()["paths"]
    assert "/api/items" in paths
    assert "/api/tasks" in paths
    assert "/api/summary" in paths
    assert "/api/auth/token" in paths


def test_register_login_and_me(client):
    registered = client.post(
        "/api/auth/register",
        json={"email": "Ana@Arca.local", "full_name": "Ana Ribeiro", "password": "senha-forte"},
    )
    assert registered.status_code == 201
    token = registered.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "ana@arca.local"
    assert me.json()["full_name"] == "Ana Ribeiro"

    logged = client.post(
        "/api/auth/login",
        json={"email": "ana@arca.local", "password": "senha-forte"},
    )
    assert logged.status_code == 200
    assert logged.json()["token_type"] == "bearer"


def test_login_form_for_docs(client):
    client.post(
        "/api/auth/register",
        json={"email": "form@arca.local", "full_name": "Form", "password": "senha-forte"},
    )
    response = client.post(
        "/api/auth/token",
        data={"username": "form@arca.local", "password": "senha-forte"},
    )
    assert response.status_code == 200
    assert response.json()["access_token"]


def test_duplicate_email_and_bad_password(client):
    payload = {"email": "qa@arca.local", "full_name": "QA", "password": "senha-forte"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    again = client.post("/api/auth/register", json=payload)
    assert again.status_code == 409
    assert again.json()["detail"] == "email_taken"

    short = client.post(
        "/api/auth/register",
        json={"email": "short@arca.local", "full_name": "Short", "password": "curta"},
    )
    assert short.status_code == 422

    wrong = client.post(
        "/api/auth/login",
        json={"email": "qa@arca.local", "password": "senha-errada"},
    )
    assert wrong.status_code == 401
    assert wrong.json()["detail"] == "invalid_credentials"


def test_protected_route_requires_token(client):
    missing = client.get("/api/items")
    assert missing.status_code == 401
    forged = client.get("/api/summary", headers={"Authorization": "Bearer not-a-token"})
    assert forged.status_code == 401
