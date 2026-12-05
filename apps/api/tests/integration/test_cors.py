from fastapi.testclient import TestClient

VITE_ORIGIN = "http://127.0.0.1:5173"


def test_preflight_allows_vite_origin(client: TestClient) -> None:
    response = client.options(
        "/api/auth/login",
        headers={
            "Origin": VITE_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == VITE_ORIGIN
    allowed_headers = response.headers["access-control-allow-headers"].lower()
    assert "authorization" in allowed_headers
    assert "content-type" in allowed_headers
