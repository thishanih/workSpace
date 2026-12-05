from fastapi.testclient import TestClient


def test_any_workspace_member_can_list_workspace_users(
    client: TestClient,
    register_user,
) -> None:
    owner = register_user("users-owner@example.com")
    member = register_user(
        "users-member@example.com",
        workspace_owner=owner,
    )
    other_workspace_user = register_user("users-other@example.com")
    headers = {"Authorization": f"Bearer {member['access_token']}"}

    response = client.get("/api/users", headers=headers)

    assert response.status_code == 200, response.text
    assert response.json() == [
        {"id": owner["user"]["id"], "name": owner["user"]["name"]},
        {"id": member["user"]["id"], "name": member["user"]["name"]},
    ]
    assert other_workspace_user["user"]["id"] not in {
        user["id"] for user in response.json()
    }


def test_user_profile_can_be_read_and_updated(
    client: TestClient,
    register_user,
) -> None:
    account = register_user("profile@example.com", name="Original Name")
    headers = {"Authorization": f"Bearer {account['access_token']}"}

    profile = client.get("/api/users/me", headers=headers)
    assert profile.status_code == 200, profile.text
    assert profile.json()["id"] == account["user"]["id"]
    assert profile.json()["name"] == "Original Name"
    assert "password_hash" not in profile.json()

    updated = client.patch(
        "/api/users/me",
        headers=headers,
        json={"name": "Updated Name"},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["name"] == "Updated Name"
    assert client.get("/api/users/me", headers=headers).json()["name"] == "Updated Name"
