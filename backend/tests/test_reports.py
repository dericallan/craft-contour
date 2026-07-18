import uuid
from datetime import datetime, timezone

from httpx import ASGITransport, AsyncClient

from database.session import SessionLocal
from main import app
from models.order import Order, OrderStatus

SHIPPING_ADDRESS = {
    "line1": "123 Main St",
    "city": "Springfield",
    "region": "IL",
    "postal_code": "62704",
    "country": "US",
}

TODAY = datetime.now(timezone.utc).date()


async def _create_product(client, headers, name, sku, price, stock_quantity=10, low_stock_threshold=5):
    category_resp = await client.post(
        "/api/v1/categories", json={"name": f"{name} Category"}, headers=headers
    )
    category_id = category_resp.json()["id"]
    product_resp = await client.post(
        "/api/v1/products",
        json={
            "category_id": category_id,
            "name": name,
            "price": price,
            "sku": sku,
            "stock_quantity": stock_quantity,
            "low_stock_threshold": low_stock_threshold,
            "status": "active",
        },
        headers=headers,
    )
    assert product_resp.status_code == 201
    return product_resp.json()["id"]


async def _checkout_and_mark(client, headers, product_id, quantity, status: OrderStatus):
    await client.post(
        "/api/v1/cart/items", json={"product_id": product_id, "quantity": quantity}, headers=headers
    )
    resp = await client.post(
        "/api/v1/orders/checkout", json={"shipping_address": SHIPPING_ADDRESS}, headers=headers
    )
    assert resp.status_code == 201
    order_id = resp.json()["id"]

    async with SessionLocal() as session:
        order = await session.get(Order, uuid.UUID(order_id))
        order.status = status
        await session.commit()

    return order_id


async def test_sales_report_totals_and_top_products(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Candle", "RPT-CANDLE-1", "20.00")
        await _checkout_and_mark(client, customer_headers, product_id, 2, OrderStatus.DELIVERED)

        # A pending order shouldn't count as a sale.
        other_product_id = await _create_product(client, admin_headers, "Soap", "RPT-SOAP-1", "10.00")
        await client.post(
            "/api/v1/cart/items",
            json={"product_id": other_product_id, "quantity": 1},
            headers=customer_headers,
        )
        await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )

        resp = await client.get(
            "/api/v1/admin/reports/sales",
            params={"from": TODAY.isoformat(), "to": TODAY.isoformat()},
            headers=admin_headers,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["order_count"] == 1
        assert body["total_revenue"] == 40.0
        assert body["top_products"][0]["product_name"] == "Candle"
        assert body["top_products"][0]["quantity_sold"] == 2


async def test_appointment_report_by_status_and_service(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        service_resp = await client.post(
            "/api/v1/admin/services",
            json={"name": "Bridal Makeup", "duration_minutes": 60, "price": "150.00"},
            headers=admin_headers,
        )
        service_id = service_resp.json()["id"]

        book_resp = await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{TODAY.isoformat()}T09:00:00Z"},
            headers=customer_headers,
        )
        assert book_resp.status_code == 201

        resp = await client.get(
            "/api/v1/admin/reports/appointments",
            params={"from": TODAY.isoformat(), "to": TODAY.isoformat()},
            headers=admin_headers,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] == 1
        assert {"status": "booked", "count": 1} in body["by_status"]
        assert body["by_service"][0]["service_name"] == "Bridal Makeup"
        assert body["by_service"][0]["count"] == 1


async def test_dashboard_metrics(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(
            client, admin_headers, "Lantern", "RPT-LANTERN-1", "18.00", stock_quantity=2, low_stock_threshold=5
        )
        await _checkout_and_mark(client, customer_headers, product_id, 1, OrderStatus.PAID)

        service_resp = await client.post(
            "/api/v1/admin/services",
            json={"name": "Party Makeup", "duration_minutes": 45, "price": "80.00"},
            headers=admin_headers,
        )
        service_id = service_resp.json()["id"]
        await client.post(
            "/api/v1/appointments",
            json={"service_id": service_id, "slot_start": f"{TODAY.isoformat()}T11:00:00Z"},
            headers=customer_headers,
        )

        resp = await client.get("/api/v1/admin/dashboard", headers=admin_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["orders_today"] == 1
        assert body["revenue_today"] == 18.0
        assert body["pending_appointments"] == 1
        assert body["low_stock_count"] == 1


async def test_low_stock_endpoint(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        low_id = await _create_product(
            client, admin_headers, "Low Stock Vase", "RPT-VASE-1", "30.00", stock_quantity=1, low_stock_threshold=5
        )
        await _create_product(
            client, admin_headers, "Well Stocked Mug", "RPT-MUG-1", "12.00", stock_quantity=50, low_stock_threshold=5
        )

        resp = await client.get("/api/v1/admin/inventory/low-stock", headers=admin_headers)
        assert resp.status_code == 200
        ids = {item["id"] for item in resp.json()}
        assert low_id in ids
        assert len(resp.json()) == 1


async def test_export_sales_csv(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Tray", "RPT-TRAY-1", "25.00")
        await _checkout_and_mark(client, customer_headers, product_id, 1, OrderStatus.DELIVERED)

        resp = await client.get(
            "/api/v1/admin/reports/export",
            params={"type": "sales", "from": TODAY.isoformat(), "to": TODAY.isoformat()},
            headers=admin_headers,
        )
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("text/csv")
        assert "Product,Quantity Sold,Revenue" in resp.text
        assert "Tray" in resp.text


async def test_reports_require_admin(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get(
            "/api/v1/admin/reports/sales",
            params={"from": TODAY.isoformat(), "to": TODAY.isoformat()},
            headers=customer_headers,
        )
        assert resp.status_code == 403
        assert resp.json()["error"]["code"] == "FORBIDDEN"
