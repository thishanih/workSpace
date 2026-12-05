from fastapi.testclient import TestClient


def test_register_returns_user_and_token_pair(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "register@example.com",
            "name": "Register User",
            "password": "valid-password",
            "workspace_name": "Register Workspace",
        },
    )

    assert response.status_code == 201, response.text
    payload = response.json()
    assert payload["access_token"]
    assert payload["refresh_token"]
    assert payload["token_type"] == "bearer"
    assert payload["user"]["email"] == "register@example.com"
    assert payload["user"]["name"] == "Register User"
    assert payload["user"]["role"] == "owner"
    assert payload["user"]["workspace_id"]
    assert "password_hash" not in payload["user"]


def test_registration_cannot_grant_admin_role(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "self-promote@example.com",
            "name": "Self Promote",
            "password": "valid-password",
            "role": "admin",
            "workspace_name": "Self Promote Workspace",
        },
    )

    assert response.status_code == 201, response.text
    assert response.json()["user"]["role"] == "owner"


def test_login_returns_user_and_token_pair(
    client: TestClient,
    register_user,
) -> None:
    registered = register_user("login@example.com")

    response = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "valid-password"},
    )

    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["access_token"]
    assert payload["refresh_token"]
    assert payload["user"]["id"] == registered["user"]["id"]


def test_logout_revokes_refresh_token_and_is_idempotent(
    client: TestClient,
    register_user,
) -> None:
    account = register_user("logout@example.com")
    payload = {"refresh_token": account["refresh_token"]}

    response = client.post("/api/auth/logout", json=payload)

    assert response.status_code == 204
    assert response.content == b""

    refresh_response = client.post("/api/auth/refresh", json=payload)
    assert refresh_response.status_code == 401

    repeated_logout = client.post("/api/auth/logout", json=payload)
    assert repeated_logout.status_code == 204


def test_logout_with_invalid_token_is_idempotent(client: TestClient) -> None:
    response = client.post(
        "/api/auth/logout",
        json={"refresh_token": "not-a-token"},
    )

    assert response.status_code == 204


def test_logout_only_revokes_the_submitted_refresh_token(
    client: TestClient,
    register_user,
) -> None:
    first_account = register_user("logout-first@example.com")
    second_account = register_user("logout-second@example.com")

    response = client.post(
        "/api/auth/logout",
        json={"refresh_token": first_account["refresh_token"]},
    )
    assert response.status_code == 204

    second_refresh = client.post(
        "/api/auth/refresh",
        json={"refresh_token": second_account["refresh_token"]},
    )
    assert second_refresh.status_code == 200, second_refresh.text
