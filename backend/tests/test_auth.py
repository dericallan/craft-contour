import pytest
from httpx import ASGITransport, AsyncClient

from authentication.dependencies import require_role
from errors import AppError
from main import app
from models.user import User, UserRole


async def test_full_auth_flow(monkeypatch) -> None:
    captured = {}
    monkeypatch.setattr(
        "authentication.service.send_password_reset_email",
        lambda to_email, reset_link: captured.update(link=reset_link),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        register_resp = await client.post(
            "/api/v1/auth/register",
            json={"email": "jane@example.com", "password": "correct-horse", "full_name": "Jane Doe"},
        )
        assert register_resp.status_code == 201
        assert register_resp.json()["email"] == "jane@example.com"

        dup_resp = await client.post(
            "/api/v1/auth/register",
            json={"email": "jane@example.com", "password": "correct-horse", "full_name": "Jane Doe"},
        )
        assert dup_resp.status_code == 409
        assert dup_resp.json()["error"]["code"] == "EMAIL_TAKEN"

        bad_login = await client.post(
            "/api/v1/auth/login", json={"email": "jane@example.com", "password": "wrong"}
        )
        assert bad_login.status_code == 401
        assert bad_login.json()["error"]["code"] == "INVALID_CREDENTIALS"

        login_resp = await client.post(
            "/api/v1/auth/login", json={"email": "jane@example.com", "password": "correct-horse"}
        )
        assert login_resp.status_code == 200
        tokens = login_resp.json()
        access_token, refresh_token = tokens["access_token"], tokens["refresh_token"]

        me_resp = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == "jane@example.com"

        no_auth_resp = await client.get("/api/v1/auth/me")
        assert no_auth_resp.status_code in (401, 403)

        refresh_resp = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
        assert refresh_resp.status_code == 200
        new_tokens = refresh_resp.json()
        new_access, new_refresh = new_tokens["access_token"], new_tokens["refresh_token"]
        assert new_refresh != refresh_token

        old_refresh_retry = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
        assert old_refresh_retry.status_code == 401
        assert old_refresh_retry.json()["error"]["code"] == "INVALID_TOKEN"

        logout_resp = await client.post(
            "/api/v1/auth/logout",
            json={"refresh_token": new_refresh},
            headers={"Authorization": f"Bearer {new_access}"},
        )
        assert logout_resp.status_code == 204

        post_logout_refresh = await client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
        assert post_logout_refresh.status_code == 401

        unknown_reset_req = await client.post(
            "/api/v1/auth/password-reset/request", json={"email": "nobody@example.com"}
        )
        assert unknown_reset_req.status_code == 204
        assert "link" not in captured

        reset_req_resp = await client.post(
            "/api/v1/auth/password-reset/request", json={"email": "jane@example.com"}
        )
        assert reset_req_resp.status_code == 204
        assert "link" in captured
        reset_token = captured["link"].split("token=")[1]

        confirm_resp = await client.post(
            "/api/v1/auth/password-reset/confirm",
            json={"token": reset_token, "new_password": "new-correct-horse"},
        )
        assert confirm_resp.status_code == 204

        old_pw_login = await client.post(
            "/api/v1/auth/login", json={"email": "jane@example.com", "password": "correct-horse"}
        )
        assert old_pw_login.status_code == 401

        new_pw_login = await client.post(
            "/api/v1/auth/login", json={"email": "jane@example.com", "password": "new-correct-horse"}
        )
        assert new_pw_login.status_code == 200

        reuse_resp = await client.post(
            "/api/v1/auth/password-reset/confirm",
            json={"token": reset_token, "new_password": "another-one"},
        )
        assert reuse_resp.status_code == 401
        assert reuse_resp.json()["error"]["code"] == "INVALID_TOKEN"


async def test_change_password_flow() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/auth/register",
            json={"email": "mark@example.com", "password": "correct-horse", "full_name": "Mark Doe"},
        )
        login_resp = await client.post(
            "/api/v1/auth/login", json={"email": "mark@example.com", "password": "correct-horse"}
        )
        tokens = login_resp.json()
        access_token, refresh_token = tokens["access_token"], tokens["refresh_token"]
        headers = {"Authorization": f"Bearer {access_token}"}

        wrong_current = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "not-the-password", "new_password": "new-correct-horse"},
            headers=headers,
        )
        assert wrong_current.status_code == 401
        assert wrong_current.json()["error"]["code"] == "INVALID_CREDENTIALS"

        change_resp = await client.post(
            "/api/v1/auth/change-password",
            json={"current_password": "correct-horse", "new_password": "new-correct-horse"},
            headers=headers,
        )
        assert change_resp.status_code == 204

        old_pw_login = await client.post(
            "/api/v1/auth/login", json={"email": "mark@example.com", "password": "correct-horse"}
        )
        assert old_pw_login.status_code == 401

        new_pw_login = await client.post(
            "/api/v1/auth/login", json={"email": "mark@example.com", "password": "new-correct-horse"}
        )
        assert new_pw_login.status_code == 200

        # Changing the password revokes existing sessions everywhere, including the one used to change it.
        stale_refresh = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
        assert stale_refresh.status_code == 401


async def test_require_role_blocks_other_roles() -> None:
    checker = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)
    fake_customer = User(role=UserRole.CUSTOMER, email="x@example.com")

    with pytest.raises(AppError) as exc_info:
        await checker(fake_customer)

    assert exc_info.value.code == "FORBIDDEN"
    assert exc_info.value.status_code == 403


async def test_require_role_allows_matching_role() -> None:
    checker = require_role(UserRole.ADMIN)
    fake_admin = User(role=UserRole.ADMIN, email="admin@example.com")

    result = await checker(fake_admin)

    assert result is fake_admin
