import pytest
from bson import ObjectId
from fastapi.testclient import TestClient
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError


def register(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "name": "Owner",
            "password": "valid-password",
            "workspace_name": " First workspace ",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def headers(account: dict) -> dict:
    return {"Authorization": f"Bearer {account['access_token']}"}


def member(client: TestClient, account: dict, email: str, role: str = "user"):
    return client.post(
        "/api/auth/register/member",
        headers=headers(account),
        json={
            "email": email,
            "name": "Member",
            "password": "valid-password",
            "role": role,
        },
    )


def login(client: TestClient, email: str):
    return client.post(
        "/api/auth/login", json={"email": email, "password": "valid-password"}
    )


def test_registration_and_membership_are_scoped(client: TestClient, database: Database):
    owner = register(client, "owner@example.com")
    other = register(client, "other@example.com")
    workspace_id = owner["user"]["workspace_id"]
    assert ObjectId.is_valid(workspace_id)
    assert (
        database["workspaces"].find_one({"_id": ObjectId(workspace_id)})["status"]
        == "active"
    )
    assert (
        client.get("/api/workspaces/me", headers=headers(owner)).json()["name"]
        == "First workspace"
    )
    assert other["user"]["workspace_id"] != workspace_id

    created = member(client, owner, "admin@example.com", "admin")
    assert created.status_code == 201, created.text
    assert created.json()["workspace_id"] == workspace_id
    assert "access_token" not in created.json()
    admin = login(client, "admin@example.com").json()
    assert member(client, admin, "user@example.com").status_code == 201
    user = login(client, "user@example.com").json()
    assert member(client, user, "denied@example.com").status_code == 403
    assert member(client, owner, "owner2@example.com", "owner").status_code == 422
    assert member(client, owner, "admin@example.com").status_code == 409
    assert client.get("/api/workspaces/me", headers=headers(user)).status_code == 403
    assert (
        client.patch(
            "/api/workspaces/me", headers=headers(admin), json={"name": "Renamed"}
        ).status_code
        == 200
    )
    assert (
        client.get("/api/workspaces/me", headers=headers(other)).json()["name"]
        == "First workspace"
    )
    for method, path in [
        ("post", "/api/workspaces/me/deactivate"),
        ("post", "/api/workspaces/me/reactivate"),
        ("delete", "/api/workspaces/me"),
    ]:
        assert getattr(client, method)(path, headers=headers(admin)).status_code == 403


def test_lifecycle_restricts_login_refresh_and_access(client: TestClient):
    owner = register(client, "life-owner@example.com")
    assert member(client, owner, "life-user@example.com").status_code == 201
    user = login(client, "life-user@example.com").json()
    assert (
        client.post("/api/workspaces/me/deactivate", headers=headers(owner)).json()[
            "status"
        ]
        == "deactivated"
    )
    assert login(client, "life-user@example.com").status_code == 403
    assert (
        client.post(
            "/api/auth/refresh", json={"refresh_token": user["refresh_token"]}
        ).status_code
        == 403
    )
    for path in ["/api/users/me", "/api/workspaces/me", "/api/todos"]:
        assert client.get(path, headers=headers(owner)).status_code == 403
        assert client.get(path, headers=headers(user)).status_code == 403
    assert (
        client.post("/api/workspaces/me/reactivate", headers=headers(user)).status_code
        == 403
    )
    assert (
        client.delete("/api/workspaces/me", headers=headers(owner)).status_code == 403
    )
    logged_in = login(client, "life-owner@example.com")
    assert logged_in.status_code == 200
    refreshed = client.post(
        "/api/auth/refresh", json={"refresh_token": owner["refresh_token"]}
    )
    assert refreshed.status_code == 200
    assert (
        client.post(
            "/api/workspaces/me/reactivate", headers=headers(refreshed.json())
        ).json()["status"]
        == "active"
    )
    assert (
        client.post("/api/workspaces/me/reactivate", headers=headers(owner)).status_code
        == 200
    )
    assert client.get("/api/users/me", headers=headers(user)).status_code == 200
    assert (
        client.post(
            "/api/auth/refresh", json={"refresh_token": user["refresh_token"]}
        ).status_code
        == 200
    )
    assert (
        client.delete("/api/workspaces/me", headers=headers(owner)).json()["status"]
        == "deleted"
    )
    assert login(client, "life-owner@example.com").status_code == 403
    assert (
        client.post(
            "/api/auth/refresh",
            json={"refresh_token": refreshed.json()["refresh_token"]},
        ).status_code
        == 403
    )
    assert (
        client.post("/api/workspaces/me/reactivate", headers=headers(owner)).status_code
        == 403
    )


def test_failed_owner_creation_removes_workspace(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
):
    users = database["users"]

    def fail_insert(document):
        raise DuplicateKeyError("duplicate")

    monkeypatch.setattr(users, "insert_one", fail_insert)
    response = client.post(
        "/api/auth/register",
        json={
            "email": "duplicate@example.com",
            "name": "Owner",
            "password": "valid-password",
            "workspace_name": "Workspace",
        },
    )
    assert response.status_code == 409
    assert database["workspaces"].count_documents({}) == 0
    assert database["users"].count_documents({}) == 0


def test_token_creation_failure_rolls_back_owner_and_workspace(
    client: TestClient, database: Database, monkeypatch: pytest.MonkeyPatch
):
    tokens = database["refresh_tokens"]

    def fail_insert(document):
        raise RuntimeError("token storage failed")

    monkeypatch.setattr(tokens, "insert_one", fail_insert)
    with pytest.raises(RuntimeError, match="token storage failed"):
        register(client, "failed-token@example.com")
    assert database["workspaces"].count_documents({}) == 0
    assert database["users"].count_documents({}) == 0
    assert database["refresh_tokens"].count_documents({}) == 0


def test_missing_workspace_is_rejected(client: TestClient, database: Database):
    owner = register(client, "missing-workspace@example.com")
    database["workspaces"].delete_one({"_id": ObjectId(owner["user"]["workspace_id"])})
    assert client.get("/api/users/me", headers=headers(owner)).status_code == 403
    assert login(client, "missing-workspace@example.com").status_code == 403


def test_refresh_tokens_are_workspace_scoped(client: TestClient, database: Database):
    owner = register(client, "scoped-token@example.com")
    token = owner["refresh_token"]
    record = database["refresh_tokens"].find_one({"user_id": owner["user"]["id"]})
    assert record["workspace_id"] == owner["user"]["workspace_id"]
    database["refresh_tokens"].update_one(
        {"_id": record["_id"]}, {"$set": {"workspace_id": str(ObjectId())}}
    )
    assert (
        client.post("/api/auth/refresh", json={"refresh_token": token}).status_code
        == 401
    )
    assert (
        client.post("/api/auth/logout", json={"refresh_token": token}).status_code
        == 204
    )
    assert database["refresh_tokens"].find_one({"_id": record["_id"]}) is not None
