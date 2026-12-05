from fastapi.testclient import TestClient


def _promote_to_admin(database, email: str) -> None:
    result = database["users"].update_one(
        {"email": email},
        {"$set": {"role": "admin"}},
    )
    assert result.modified_count == 1


def test_authenticated_user_can_assign_todo_and_assignee_can_read_it(
    client: TestClient,
    register_user,
    create_todo,
) -> None:
    owner = register_user("assignment-owner@example.com")
    actor = register_user("assignment-actor@example.com", workspace_owner=owner)
    assignee = register_user("assignment-user@example.com", workspace_owner=owner)
    todo = create_todo(owner["access_token"], title="Assigned task")

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {actor['access_token']}"},
        json={"assignee_ids": [assignee["user"]["id"]]},
    )

    assert response.status_code == 200, response.text
    assert "assignee_ids" not in response.json()
    assert "assignee_id" not in response.json()
    assert "assignee" not in response.json()
    assert response.json()["assignees"] == [
        {
            "id": assignee["user"]["id"],
            "name": assignee["user"]["name"],
        }
    ]
    assert response.json()["creator"] == {
        "id": owner["user"]["id"],
        "name": owner["user"]["name"],
    }
    assert response.json()["id"] == todo["id"]

    activities = client.get(
        "/api/activities",
        headers={"Authorization": f"Bearer {owner['access_token']}"},
        params={"todo_id": todo["id"]},
    )
    assert activities.status_code == 200, activities.text
    assignment_activity = next(
        item for item in activities.json()["items"] if item["action"] == "assigned"
    )
    assert assignment_activity["actor_id"] == actor["user"]["id"]
    assert assignment_activity["summary"] == (
        f"Assigned todo to {assignee['user']['email']}: Assigned task"
    )

    assigned_list = client.get(
        "/api/todos",
        headers={"Authorization": f"Bearer {assignee['access_token']}"},
    )
    assert assigned_list.status_code == 200, assigned_list.text
    assert assigned_list.json()["total"] == 1
    assert assigned_list.json()["items"][0]["id"] == todo["id"]
    assert assigned_list.json()["items"][0]["assignees"] == response.json()["assignees"]
    assert assigned_list.json()["items"][0]["creator"] == response.json()["creator"]

    assigned_read = client.get(
        f"/api/todos/{todo['id']}",
        headers={"Authorization": f"Bearer {assignee['access_token']}"},
    )
    assert assigned_read.status_code == 200, assigned_read.text
    assert assigned_read.json()["assignees"] == response.json()["assignees"]
    assert assigned_read.json()["creator"] == response.json()["creator"]


def test_todo_patch_updates_and_clears_assignees(
    client: TestClient,
    register_user,
    create_todo,
) -> None:
    owner = register_user("patch-assignment-owner@example.com")
    first_assignee = register_user(
        "patch-assignment-first@example.com", workspace_owner=owner
    )
    second_assignee = register_user(
        "patch-assignment-second@example.com", workspace_owner=owner
    )
    headers = {"Authorization": f"Bearer {owner['access_token']}"}
    todo = create_todo(owner["access_token"], title="Patch assignment")

    assigned = client.patch(
        f"/api/todos/{todo['id']}",
        headers=headers,
        json={
            "assignee_ids": [
                first_assignee["user"]["id"],
                second_assignee["user"]["id"],
            ]
        },
    )

    assert assigned.status_code == 200, assigned.text
    assert assigned.json()["assignees"] == [
        {"id": first_assignee["user"]["id"], "name": first_assignee["user"]["name"]},
        {"id": second_assignee["user"]["id"], "name": second_assignee["user"]["name"]},
    ]

    cleared = client.patch(
        f"/api/todos/{todo['id']}",
        headers=headers,
        json={"assignee_ids": []},
    )

    assert cleared.status_code == 200, cleared.text
    assert cleared.json()["assignees"] == []


def test_authenticated_user_can_assign_multiple_users_and_each_can_read_todo(
    client: TestClient,
    register_user,
    create_todo,
) -> None:
    owner = register_user("multiple-assignment-owner@example.com")
    actor = register_user(
        "multiple-assignment-actor@example.com", workspace_owner=owner
    )
    first_assignee = register_user(
        "multiple-assignment-first@example.com", workspace_owner=owner
    )
    second_assignee = register_user(
        "multiple-assignment-second@example.com", workspace_owner=owner
    )
    todo = create_todo(owner["access_token"], title="Shared task")

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {actor['access_token']}"},
        json={
            "assignee_ids": [
                first_assignee["user"]["id"],
                second_assignee["user"]["id"],
            ]
        },
    )

    assert response.status_code == 200, response.text
    result = response.json()
    assert "assignee_id" not in result
    assert "assignee_ids" not in result
    assert "assignee" not in result
    assert result["assignees"] == [
        {"id": first_assignee["user"]["id"], "name": first_assignee["user"]["name"]},
        {"id": second_assignee["user"]["id"], "name": second_assignee["user"]["name"]},
    ]

    for assignee in (first_assignee, second_assignee):
        assigned_list = client.get(
            "/api/todos",
            headers={"Authorization": f"Bearer {assignee['access_token']}"},
        )
        assert assigned_list.status_code == 200, assigned_list.text
        assert assigned_list.json()["total"] == 1
        assert assigned_list.json()["items"][0]["id"] == todo["id"]

        assigned_read = client.get(
            f"/api/todos/{todo['id']}",
            headers={"Authorization": f"Bearer {assignee['access_token']}"},
        )
        assert assigned_read.status_code == 200, assigned_read.text
        assert "assignee_ids" not in assigned_read.json()
        assert assigned_read.json()["assignees"] == result["assignees"]


def test_authenticated_user_can_create_todo_with_optional_assignees(
    client: TestClient,
    register_user,
) -> None:
    owner = register_user("create-assignee-owner@example.com")
    first_assignee = register_user(
        "create-assignee-first@example.com", workspace_owner=owner
    )
    second_assignee = register_user(
        "create-assignee-second@example.com", workspace_owner=owner
    )

    response = client.post(
        "/api/todos",
        headers={"Authorization": f"Bearer {owner['access_token']}"},
        json={
            "title": "Create shared todo",
            "assignee_ids": [
                first_assignee["user"]["id"],
                second_assignee["user"]["id"],
            ],
        },
    )

    assert response.status_code == 201, response.text
    todo = response.json()
    assert "assignee_ids" not in todo
    assert todo["assignees"] == [
        {"id": first_assignee["user"]["id"], "name": first_assignee["user"]["name"]},
        {"id": second_assignee["user"]["id"], "name": second_assignee["user"]["name"]},
    ]
    assert "assignee" not in todo
    activities = client.get(
        "/api/activities",
        headers={"Authorization": f"Bearer {owner['access_token']}"},
        params={"todo_id": todo["id"]},
    )
    assert activities.status_code == 200, activities.text
    assert {item["action"] for item in activities.json()["items"]} == {
        "created",
        "assigned",
    }


def test_admin_cannot_create_todo_with_unknown_assignee(
    client: TestClient,
    register_user,
    database,
) -> None:
    admin = register_user("create-assignee-missing-admin@example.com")
    _promote_to_admin(database, "create-assignee-missing-admin@example.com")

    response = client.post(
        "/api/todos",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={
            "title": "Invalid assignee",
            "assignee_ids": ["64a000000000000000000099"],
        },
    )

    assert response.status_code == 404, response.text


def test_admin_cannot_assign_same_user_twice(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("duplicate-assignment-owner@example.com")
    admin = register_user(
        "duplicate-assignment-admin@example.com", workspace_owner=owner
    )
    assignee = register_user(
        "duplicate-assignment-user@example.com", workspace_owner=owner
    )
    _promote_to_admin(database, "duplicate-assignment-admin@example.com")
    todo = create_todo(owner["access_token"])

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={
            "assignee_ids": [
                assignee["user"]["id"],
                assignee["user"]["id"].upper(),
            ]
        },
    )

    assert response.status_code == 422, response.text


def test_admin_cannot_use_legacy_single_assignee_field(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("legacy-assignment-owner@example.com")
    admin = register_user("legacy-assignment-admin@example.com", workspace_owner=owner)
    assignee = register_user(
        "legacy-assignment-user@example.com", workspace_owner=owner
    )
    _promote_to_admin(database, "legacy-assignment-admin@example.com")
    todo = create_todo(owner["access_token"])

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"assignee_id": assignee["user"]["id"]},
    )

    assert response.status_code == 422, response.text


def test_admin_cannot_assign_todo_to_unknown_user(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("assignment-missing-owner@example.com")
    admin = register_user("assignment-missing-admin@example.com", workspace_owner=owner)
    _promote_to_admin(database, "assignment-missing-admin@example.com")
    todo = create_todo(owner["access_token"])

    response = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"assignee_ids": ["64a000000000000000000099"]},
    )

    assert response.status_code == 404, response.text


def test_admin_can_update_another_users_todo(
    client: TestClient,
    register_user,
    create_todo,
    database,
) -> None:
    owner = register_user("admin-update-owner@example.com")
    admin = register_user("admin-update-admin@example.com", workspace_owner=owner)
    _promote_to_admin(database, "admin-update-admin@example.com")
    todo = create_todo(owner["access_token"], title="Original")

    response = client.patch(
        f"/api/todos/{todo['id']}",
        headers={"Authorization": f"Bearer {admin['access_token']}"},
        json={"title": "Updated by admin"},
    )

    assert response.status_code == 200, response.text
    assert response.json()["title"] == "Updated by admin"
