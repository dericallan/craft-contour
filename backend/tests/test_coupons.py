import uuid
from datetime import datetime, timedelta, timezone

from httpx import ASGITransport, AsyncClient

from database.session import SessionLocal
from main import app
from models.coupon import Coupon


async def test_create_and_validate_coupon(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_resp = await client.post(
            "/api/v1/admin/coupons",
            json={"code": "SAVE10", "discount_type": "percentage", "discount_value": 10},
            headers=admin_headers,
        )
        assert create_resp.status_code == 201

        validate_resp = await client.post(
            "/api/v1/coupons/validate",
            json={"code": "SAVE10", "cart_total": 100},
            headers=customer_headers,
        )
        assert validate_resp.status_code == 200
        assert validate_resp.json()["discount_amount"] == 10.0


async def test_expired_coupon_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        expired_at = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        await client.post(
            "/api/v1/admin/coupons",
            json={
                "code": "EXPIRED10",
                "discount_type": "fixed",
                "discount_value": 5,
                "expires_at": expired_at,
            },
            headers=admin_headers,
        )

        response = await client.post(
            "/api/v1/coupons/validate",
            json={"code": "EXPIRED10", "cart_total": 100},
            headers=customer_headers,
        )
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "COUPON_INVALID"


async def test_usage_limit_exhausted_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_resp = await client.post(
            "/api/v1/admin/coupons",
            json={"code": "ONEUSE", "discount_type": "fixed", "discount_value": 5, "usage_limit": 1},
            headers=admin_headers,
        )
        coupon_id = create_resp.json()["id"]

        async with SessionLocal() as session:
            coupon = await session.get(Coupon, uuid.UUID(coupon_id))
            coupon.times_used = 1
            await session.commit()

        response = await client.post(
            "/api/v1/coupons/validate",
            json={"code": "ONEUSE", "cart_total": 100},
            headers=customer_headers,
        )
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "COUPON_INVALID"


async def test_below_minimum_order_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post(
            "/api/v1/admin/coupons",
            json={"code": "MIN50", "discount_type": "fixed", "discount_value": 5, "min_order_value": 50},
            headers=admin_headers,
        )

        response = await client.post(
            "/api/v1/coupons/validate",
            json={"code": "MIN50", "cart_total": 20},
            headers=customer_headers,
        )
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "COUPON_INVALID"


async def test_coupon_write_requires_admin(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/admin/coupons",
            json={"code": "SHOULDFAIL", "discount_type": "fixed", "discount_value": 5},
            headers=customer_headers,
        )
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "FORBIDDEN"
