from fastapi.testclient import TestClient


def test_health(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_register_and_login_flow(client: TestClient) -> None:
    reg_resp = client.post(
        "/auth/register",
        json={
            "email": "prof@example.com",
            "password": "Password123",
            "role": "ENSEIGNANT",
        },
    )
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    assert data["email"] == "prof@example.com"
    assert data["role"] == "ENSEIGNANT"
    assert "id" in data

    dup_resp = client.post(
        "/auth/register",
        json={
            "email": "prof@example.com",
            "password": "Password123",
            "role": "ENSEIGNANT",
        },
    )
    assert dup_resp.status_code == 409

    short_pwd = client.post(
        "/auth/register",
        json={
            "email": "other@example.com",
            "password": "short",
            "role": "ETUDIANT",
        },
    )
    assert short_pwd.status_code == 422

    login_resp = client.post(
        "/auth/login",
        json={"email": "prof@example.com", "password": "Password123"},
    )
    assert login_resp.status_code == 200
    login_data = login_resp.json()
    assert login_data["token_type"] == "bearer"
    assert login_data["user"]["email"] == "prof@example.com"
    assert login_data["access_token"]

    bad_login = client.post(
        "/auth/login",
        json={"email": "prof@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401
