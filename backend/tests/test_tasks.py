"""Task list behavior."""


def test_task_crud_and_filters(client, auth_header):
    item = client.post(
        "/api/items",
        headers=auth_header,
        json={
            "name": "Câmera",
            "sku": "CAM-1",
            "category": "Óptica",
            "quantity": 2,
            "unit": "un",
            "location": "Bancada A",
            "min_quantity": 1,
            "unit_cost": 10,
        },
    ).json()

    created = client.post(
        "/api/tasks",
        headers=auth_header,
        json={
            "title": "Calibrar câmera",
            "description": "Padrão xadrez",
            "status": "pending",
            "priority": "high",
            "due_date": "2026-12-20",
            "item_id": item["id"],
        },
    )
    assert created.status_code == 201, created.text
    task = created.json()
    assert task["item_name"] == "Câmera"
    assert task["status"] == "pending"

    updated = client.patch(
        f"/api/tasks/{task['id']}",
        headers=auth_header,
        json={"status": "in_progress", "due_date": None},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "in_progress"
    assert updated.json()["due_date"] is None

    second = client.post(
        "/api/tasks",
        headers=auth_header,
        json={"title": "Arquivar notas", "status": "done", "priority": "low"},
    )
    assert second.status_code == 201

    pending = client.get("/api/tasks?status=in_progress", headers=auth_header)
    assert pending.json()["total"] == 1
    high = client.get("/api/tasks?priority=high", headers=auth_header)
    assert high.json()["total"] == 1
    linked = client.get(f"/api/tasks?item_id={item['id']}", headers=auth_header)
    assert linked.json()["total"] == 1
    search = client.get("/api/tasks?q=xadrez", headers=auth_header)
    assert search.json()["total"] == 1

    missing_item = client.post(
        "/api/tasks",
        headers=auth_header,
        json={"title": "Sem item", "item_id": 9999},
    )
    assert missing_item.status_code == 404
    assert missing_item.json()["detail"] == "item_not_found"

    assert client.get("/api/tasks/9999", headers=auth_header).status_code == 404
    assert client.delete(f"/api/tasks/{task['id']}", headers=auth_header).status_code == 204
    assert client.get(f"/api/tasks/{task['id']}", headers=auth_header).status_code == 404
