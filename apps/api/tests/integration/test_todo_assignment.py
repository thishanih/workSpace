from fastapi.testclient import TestClient


def _promote_to_admin(database, email: str) -> None:
    result = database["users"].update_one(
        {"email": email},
        {"$set": {"role": "admin"}},
    )
    assert result.modified_count == 1


def test_admin_can_assign_todo_and_assignee_can_read_it(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("assignment-owner@example.com")
    admin = register_user("assignment-admin@example.com")
    assignee = register_user("assignment-user@example.com")
    _promote_to_admin(database, "assignment-admin@example.com")
    todo = create_todo(owner["access_token"], title="Assigned task")

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"assignee_id": assignee["user"]["id"]},
    )

    assert response.status_code == 200, response.text
    assert response.json()["assignee_id"] == assignee["user"]["id"]
    assert response.json()["assignee"] == {
        "id": assignee["user"]["id"],
        "name": assignee["user"]["name"],
    }
    assert response.json()["creator"] == {
        "id": owner["user"]["id"],
        "name": owner["user"]["name"],
    }
    assert response.json()["id"] == todo["id"]

    assigned_list = client.get(
        "/api/todos",
        headers={"Authorization": f"Bearer {assignee['access_token']}"},
    )
    assert assigned_list.status_code == 200, assigned_list.text
    assert assigned_list.json()["total"] == 1
    assert assigned_list.json()["items"][0]["id"] == todo["id"]
    assert assigned_list.json()["items"][0]["assignee"] == response.json()["assignee"]
    assert assigned_list.json()["items"][0]["creator"] == response.json()["creator"]

    assigned_read = client.get(
        f"/api/todos/{todo['id']}",
        headers={"Authorization": f"Bearer {assignee['access_token']}"},
    )
    assert assigned_read.status_code == 200, assigned_read.text
    assert assigned_read.json()["assignee"] == response.json()["assignee"]
    assert assigned_read.json()["creator"] == response.json()["creator"]


def test_regular_user_cannot_assign_todos(
    client: TestClient,
    register_user,
    create_todo,
) -> None:
    owner = register_user("assignment-denied-owner@example.com")
    assignee = register_user("assignment-denied-target@example.com")
    todo = create_todo(owner["access_token"])

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {owner['access_token']}"},
        json={"assignee_id": assignee["user"]["id"]},
    )

    assert response.status_code == 403, response.text


def test_admin_cannot_assign_todo_to_unknown_user(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("assignment-missing-owner@example.com")
    admin = register_user("assignment-missing-admin@example.com")
    _promote_to_admin(database, "assignment-missing-admin@example.com")
    todo = create_todo(owner["access_token"])

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"assignee_id": "64a000000000000000000099"},
    )

    assert response.status_code == 404, response.text


def test_admin_can_update_another_users_todo(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("admin-update-owner@example.com")
    admin = register_user("admin-update-admin@example.com")
    _promote_to_admin(database, "admin-update-admin@example.com")
    todo = create_todo(owner["access_token"], title="Original")

    response = client.patch(
        f"/api/todos/{todo['id']}",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"title": "Updated by admin"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["title"] == "Updated by admin"
