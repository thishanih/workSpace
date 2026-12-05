from bson import ObjectId
from fastapi.testclient import TestClient


def test_workspace_isolates_todos_assignments_comments_and_activities(
    client: TestClient, register_user, create_todo, create_comment, database
) -> None:
    first = register_user("workspace-first@example.com")
    second = register_user("workspace-second@example.com")
    member = register_user("workspace-member@example.com", workspace_owner=first)
    todo = create_todo(first["access_token"])
    comment = create_comment(first["access_token"], todo["id"])
    first_headers = {"Authorization": f"Bearer {first['access_token']}"}
    second_headers = {"Authorization": f"Bearer {second['access_token']}"}

    assigned = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers=first_headers,
        json={"assignee_ids": [member["user"]["id"]]},
    )
    assert assigned.status_code == 200, assigned.text
    cross_assignment = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers=first_headers,
        json={"assignee_ids": [second["user"]["id"]]},
    )
    assert cross_assignment.status_code == 404
    cross_todo_assignment = client.put(
        f"/api/todos/{todo['id']}/assignee",
        headers=second_headers,
        json={"assignee_ids": [second["user"]["id"]]},
    )
    assert cross_todo_assignment.status_code == 404
    cross_create = client.post(
        "/api/todos",
        headers=second_headers,
        json={"title": "Invalid", "assignee_ids": [member["user"]["id"]]},
    )
    assert cross_create.status_code == 404
    assert (
        client.get(f"/api/todos/{todo['id']}", headers=second_headers).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/todos/{todo['id']}", headers=second_headers, json={"title": "stolen"}
        ).status_code
        == 404
    )
    assert (
        client.get(
            f"/api/todos/{todo['id']}/comments", headers=second_headers
        ).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/todos/{todo['id']}/comments/{comment['id']}",
            headers=second_headers,
            json={"body": "stolen"},
        ).status_code
        == 404
    )
    activity = client.get("/api/activities", headers=first_headers).json()["items"][0]
    assert (
        client.get(
            f"/api/activities/{activity['id']}", headers=second_headers
        ).status_code
        == 404
    )
    assert client.get("/api/activities", headers=second_headers).json()["total"] == 0

    # Even corrupt legacy assignments cannot make cross-workspace data visible.
    database["todos"].update_one(
        {"_id": ObjectId(todo["id"])},
        {"$set": {"assignee_ids": [second["user"]["id"]]}},
    )
    assert client.get("/api/todos", headers=second_headers).json()["total"] == 0
    assert (
        client.get(f"/api/todos/{todo['id']}", headers=second_headers).status_code
        == 404
    )
