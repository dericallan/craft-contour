import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from authentication.security import hash_password
from database.session import SessionLocal
from main import app
from models.user import User, UserRole


@pytest_asyncio.fixture(autouse=True)
async def clean_tables():
    async with SessionLocal() as session:
        await session.execute(
            text(
                "TRUNCATE TABLE refresh_tokens, password_reset_tokens, users, "
                "product_images, product_variants, products, categories, "
                "addresses, carts, cart_items, orders, order_items, coupons, "
                "wishlists, wishlist_items, payments, services, appointments, reviews, "
                "analytics_events CASCADE"
            )
        )
        await session.commit()
    yield


@pytest_asyncio.fixture
async def admin_headers() -> dict[str, str]:
    async with SessionLocal() as session:
        user = User(
            email="admin-fixture@example.com",
            password_hash=hash_password("fixture-pass-123"),
            full_name="Admin Fixture",
            role=UserRole.ADMIN,
        )
        session.add(user)
        await session.commit()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "admin-fixture@example.com", "password": "fixture-pass-123"},
        )
    access_token = response.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


@pytest_asyncio.fixture
async def customer_headers() -> dict[str, str]:
    async with SessionLocal() as session:
        user = User(
            email="customer-fixture@example.com",
            password_hash=hash_password("fixture-pass-123"),
            full_name="Customer Fixture",
            role=UserRole.CUSTOMER,
        )
        session.add(user)
        await session.commit()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "customer-fixture@example.com", "password": "fixture-pass-123"},
        )
    access_token = response.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}


@pytest_asyncio.fixture
async def other_customer_headers() -> dict[str, str]:
    async with SessionLocal() as session:
        user = User(
            email="other-customer-fixture@example.com",
            password_hash=hash_password("fixture-pass-123"),
            full_name="Other Customer Fixture",
            role=UserRole.CUSTOMER,
        )
        session.add(user)
        await session.commit()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "other-customer-fixture@example.com", "password": "fixture-pass-123"},
        )
    access_token = response.json()["access_token"]
    return {"Authorization": f"Bearer {access_token}"}
