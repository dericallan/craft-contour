from httpx import ASGITransport, AsyncClient

from main import app

BOOKING_DATE = "2026-08-03"


async def _create_service(client, headers, name="Bridal Makeup", duration_minutes=60, price="150.00"):
    resp = await client.post(
        "/api/v1/admin/services",
        json={"name": name, "duration_minutes": duration_minutes, "price": price},
        headers=headers,
    )
    assert resp.status_code == 201
    return resp.json()["id"]


async def test_slots_exclude_booked_range(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_id = await _create_service(client, admin_headers)

        slots_before = await client.get(f"/api/v1/services/{service_id}/slots?date={BOOKING_DATE}")
        assert slots_before.status_code == 200
        first_slot = slots_before.json()["slots"][0]
        assert first_slot.startswith(f"{BOOKING_DATE}T09:00:00")

        book_resp = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": first_slot},
            headers=customer_headers,
        )
        assert book_resp.status_code == 201

        slots_after = await client.get(f"/api/v1/services/{service_id}/slots?date={BOOKING_DATE}")
        assert first_slot not in slots_after.json()["slots"]


async def test_overlapping_booking_rejected(admin_headers, customer_headers, other_customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_id = await _create_service(client, admin_headers, duration_minutes=60)
        slot_start = f"{BOOKING_DATE}T09:00:00Z"

        first = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": slot_start},
            headers=customer_headers,
        )
        assert first.status_code == 201

        overlapping_start = f"{BOOKING_DATE}T09:30:00Z"
        second = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": overlapping_start},
            headers=other_customer_headers,
        )
        assert second.status_code == 409
        assert second.json()["error"]["code"] == "SLOT_UNAVAILABLE"


async def test_customer_can_cancel_own_appointment(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_id = await _create_service(client, admin_headers)
        book_resp = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{BOOKING_DATE}T09:00:00Z"},
            headers=customer_headers,
        )
        appointment_id = book_resp.json()["id"]

        cancel_resp = await client.post(
            f"/api/v1/appointments/{appointment_id}/cancel", headers=customer_headers
        )
        assert cancel_resp.status_code == 200
        assert cancel_resp.json()["status"] == "cancelled"


async def test_cancelling_others_appointment_forbidden(
    admin_headers, customer_headers, other_customer_headers
) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_id = await _create_service(client, admin_headers)
        book_resp = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{BOOKING_DATE}T09:00:00Z"},
            headers=customer_headers,
        )
        appointment_id = book_resp.json()["id"]

        cancel_resp = await client.post(
            f"/api/v1/appointments/{appointment_id}/cancel", headers=other_customer_headers
        )
        assert cancel_resp.status_code == 403
        assert cancel_resp.json()["error"]["code"] == "FORBIDDEN"


async def test_admin_calendar_view(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_id = await _create_service(client, admin_headers)
        await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{BOOKING_DATE}T09:00:00Z"},
            headers=customer_headers,
        )

        calendar_resp = await client.get(
            "/api/v1/admin/appointments",
            params={"date_from": f"{BOOKING_DATE}T00:00:00Z", "date_to": f"{BOOKING_DATE}T23:59:59Z"},
            headers=admin_headers,
        )
        assert calendar_resp.status_code == 200
        appointments = calendar_resp.json()
        assert len(appointments) == 1
        assert appointments[0]["service_name"] == "Bridal Makeup"


async def test_service_write_requires_admin(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/admin/services",
            json={"name": "Should Fail", "duration_minutes": 30, "price": "10.00"},
            headers=customer_headers,
        )
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "FORBIDDEN"


async def test_service_can_be_created_without_duration(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_resp = await client.post(
            "/api/v1/admin/services",
            json={"name": "Bespoke Makeup", "price": "199.00"},
            headers=admin_headers,
        )
        assert create_resp.status_code == 201
        service = create_resp.json()
        assert service["duration_minutes"] is None

        list_resp = await client.get("/api/v1/services")
        assert list_resp.status_code == 200
        assert any(s["id"] == service["id"] for s in list_resp.json())


async def test_service_without_duration_has_no_slots(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_resp = await client.post(
            "/api/v1/admin/services",
            json={"name": "Bespoke Makeup", "price": "199.00"},
            headers=admin_headers,
        )
        service_id = create_resp.json()["id"]

        slots_resp = await client.get(f"/api/v1/services/{service_id}/slots?date={BOOKING_DATE}")
        assert slots_resp.status_code == 200
        assert slots_resp.json()["slots"] == []


async def test_service_without_duration_rejects_booking(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        create_resp = await client.post(
            "/api/v1/admin/services",
            json={"name": "Bespoke Makeup", "price": "199.00"},
            headers=admin_headers,
        )
        service_id = create_resp.json()["id"]

        book_resp = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{BOOKING_DATE}T09:00:00Z"},
            headers=customer_headers,
        )
        assert book_resp.status_code == 409
        assert book_resp.json()["error"]["code"] == "SERVICE_DURATION_NOT_SET"
