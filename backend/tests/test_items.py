"""Item catalog behavior."""


def _item(sku: str, **overrides):
    payload = {
        "name": f"Item {sku}",
        "sku": sku,
        "category": "Óptica",
        "quantity": 5,
        "unit": "un",
        "location": "Bancada A",
        "min_quantity": 2,
        "unit_cost": 10.5,
        "notes": "",
    }
    payload.update(overrides)
    return payload


def test_item_crud(client, auth_header):
    created = client.post("/api/items", headers=auth_header, json=_item("cam-5mp-01", name="Câmera"))
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["sku"] == "CAM-5MP-01"
    assert body["low_stock"] is False
    item_id = body["id"]

    fetched = client.get(f"/api/items/{item_id}", headers=auth_header)
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Câmera"

    updated = client.patch(
        f"/api/items/{item_id}",
        headers=auth_header,
        json={"quantity": 1, "notes": "baixo"},
    )
    assert updated.status_code == 200
    assert updated.json()["quantity"] == 1
    assert updated.json()["low_stock"] is True
    assert updated.json()["notes"] == "baixo"

    missing = client.get("/api/items/9999", headers=auth_header)
    assert missing.status_code == 404

    deleted = client.delete(f"/api/items/{item_id}", headers=auth_header)
    assert deleted.status_code == 204
    assert client.get(f"/api/items/{item_id}", headers=auth_header).status_code == 404


def test_sku_conflict(client, auth_header):
    assert client.post("/api/items", headers=auth_header, json=_item("LENS-16")).status_code == 201
    conflict = client.post("/api/items", headers=auth_header, json=_item("lens-16", name="Outra"))
    assert conflict.status_code == 409
    assert conflict.json()["detail"] == "sku_taken"

    created = client.post("/api/items", headers=auth_header, json=_item("OUTRO")).json()
    renamed = client.patch(
        f"/api/items/{created['id']}",
        headers=auth_header,
        json={"sku": "LENS-16"},
    )
    assert renamed.status_code == 409


def test_filters_sort_and_pagination(client, auth_header):
    for index in range(12):
        category = "Eletrônicos" if index % 2 == 0 else "Ferramentas"
        quantity = index
        response = client.post(
            "/api/items",
            headers=auth_header,
            json=_item(
                f"SKU-{index:02d}",
                name=f"Peça {index:02d}",
                category=category,
                quantity=quantity,
                min_quantity=3,
                location="Gaveta" if index < 3 else "Rack",
            ),
        )
        assert response.status_code == 201

    page = client.get("/api/items?page=1&page_size=5&sort=name", headers=auth_header)
    assert page.status_code == 200
    body = page.json()
    assert body["total"] == 12
    assert body["pages"] == 3
    assert len(body["items"]) == 5
    assert body["items"][0]["name"] <= body["items"][1]["name"]

    last = client.get("/api/items?page=3&page_size=5", headers=auth_header)
    assert len(last.json()["items"]) == 2

    low = client.get("/api/items?low_stock=true", headers=auth_header)
    assert low.json()["total"] == 4  # quantities 0, 1, 2, 3 are <= min 3
    assert all(item["low_stock"] for item in low.json()["items"])

    tools = client.get("/api/items?category=Ferramentas", headers=auth_header)
    assert tools.json()["total"] == 6

    search = client.get("/api/items?q=gaveta", headers=auth_header)
    assert search.json()["total"] == 3

    ordered = client.get("/api/items?sort=-quantity&page_size=12", headers=auth_header)
    quantities = [item["quantity"] for item in ordered.json()["items"]]
    assert quantities == sorted(quantities, reverse=True)

    categories = client.get("/api/items/categories", headers=auth_header)
    assert categories.json() == ["Eletrônicos", "Ferramentas"]

    invalid_page = client.get("/api/items?page_size=500", headers=auth_header)
    assert invalid_page.status_code == 422


def test_delete_item_unlinks_tasks(client, auth_header):
    item = client.post("/api/items", headers=auth_header, json=_item("IMU-9DOF")).json()
    task = client.post(
        "/api/tasks",
        headers=auth_header,
        json={"title": "Repor IMU", "item_id": item["id"], "priority": "high"},
    ).json()
    assert client.delete(f"/api/items/{item['id']}", headers=auth_header).status_code == 204
    fetched = client.get(f"/api/tasks/{task['id']}", headers=auth_header)
    assert fetched.status_code == 200
    assert fetched.json()["item_id"] is None
    assert fetched.json()["item_name"] is None
