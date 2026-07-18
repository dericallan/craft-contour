import uuid

from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from database.session import SessionLocal
from main import app
from models.analytics_event import AnalyticsEvent


async def test_event_recorded_for_authenticated_user(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/analytics/events",
            json={"event_type": "product_view", "payload": {"product_id": str(uuid.uuid4())}},
            headers=customer_headers,
        )
        assert resp.status_code == 202

    async with SessionLocal() as session:
        events = (await session.scalars(select(AnalyticsEvent))).all()
        assert len(events) == 1
        assert events[0].event_type == "product_view"
        assert events[0].user_id is not None


async def test_event_recorded_for_anonymous_user() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/analytics/events", json={"event_type": "checkout_start"}
        )
        assert resp.status_code == 202

    async with SessionLocal() as session:
        events = (await session.scalars(select(AnalyticsEvent))).all()
        assert len(events) == 1
        assert events[0].user_id is None


async def test_invalid_event_type_rejected() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/api/v1/analytics/events", json={"event_type": "not_a_real_event"})
        assert resp.status_code == 422
