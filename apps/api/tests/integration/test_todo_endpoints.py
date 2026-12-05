from fastapi.testclient import TestClient


def test_todo_can_be_created_listed_read_updated_and_deleted(
    client: TestClient,
    register_user,
) -> None:
    account = register_user("todos@example.com")
    headers = {"Authorization": f"Bearer {account['access_token']}"}
    payload = {
        "title": "Plan endpoint tests",
        "description": "Cover all todo operations",
        "status": "pending",
    }

    created = client.post("/api/todos", headers=headers, json=payload)
    assert created.status_code == 201, created.text
    todo = created.json()
    assert todo["title"] == payload["title"]
    assert todo["description"] == payload["description"]
    assert todo["status"] == "pending"
    assert todo["id"]
    assert todo["assignees"] == []
    assert "assignee_ids" not in todo
    assert "assignee" not in todo
    assert todo["creator"] == {
        "id": account["user"]["id"],
        "name": account["user"]["name"],
    }

    listed = client.get("/api/todos", headers=headers)
    assert listed.status_code == 200, listed.text
    assert listed.json()["total"] == 1
    assert listed.json()["items"][0]["id"] == todo["id"]
    assert "assignee_ids" not in listed.json()["items"][0]
    assert listed.json()["items"][0]["assignees"] == []
    assert listed.json()["items"][0]["creator"] == todo["creator"]

    read = client.get(f"/api/todos/{todo['id']}", headers=headers)
    assert read.status_code == 200, read.text
    assert read.json()["id"] == todo["id"]
    assert "assignee_ids" not in read.json()
    assert read.json()["assignees"] == []
    assert read.json()["creator"] == todo["creator"]

    updated = client.patch(
        f"/api/todos/{todo['id']}",
        headers=headers,
        json={"title": "Verify endpoint tests", "status": "completed"},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["title"] == "Verify endpoint tests"
    assert updated.json()["status"] == "completed"
    assert updated.json()["creator"] == todo["creator"]
    assert client.get(f"/api/todos/{todo['id']}", headers=headers).json()["status"] == (
        "completed"
    )

    deleted = client.delete(f"/api/todos/{todo['id']}", headers=headers)
    assert deleted.status_code == 204
    assert client.get(f"/api/todos/{todo['id']}", headers=headers).status_code == 404


def test_todo_list_search_matches_title_and_description_case_insensitively(
    client: TestClient,
    register_user,
    create_todo,
) -> None:
    account = register_user("search-todos@example.com")
    other_account = register_user("other-search-todos@example.com")
    headers = {"Authorization": f"Bearer {account['access_token']}"}

    title_match = create_todo(
        account["access_token"],
        title="Build C++ client",
        description=None,
    )
    description_match = create_todo(
        account["access_token"],
        title="Write the guide",
        description="Review the c++ reference",
    )
    create_todo(account["access_token"], title="Unrelated task")
    create_todo(other_account["access_token"], title="Private C++ task")

    response = client.get("/api/todos", headers=headers, params={"search": "c++"})

    assert response.status_code == 200, response.text
    assert response.json()["total"] == 2
    assert {item["id"] for item in response.json()["items"]} == {
        title_match["id"],
        description_match["id"],
    }

    second_page = client.get(
        "/api/todos",
        headers=headers,
        params={"search": "c++", "page": 2, "page_size": 1},
    )
    assert second_page.status_code == 200, second_page.text
    assert second_page.json()["total"] == 2
    assert len(second_page.json()["items"]) == 1

    blank_search = client.get("/api/todos", headers=headers, params={"search": "  "})
    assert blank_search.status_code == 200, blank_search.text
    assert blank_search.json()["total"] == 3
