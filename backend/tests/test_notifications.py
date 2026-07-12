from httpx import ASGITransport, AsyncClient

from main import app

SHIPPING_ADDRESS = {
    "line1": "123 Main St",
    "city": "Springfield",
    "region": "IL",
    "postal_code": "62704",
    "country": "US",
}


async def _create_product(client, headers, name, sku, price, stock=10):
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
            "stock_quantity": stock,
            "status": "active",
        },
        headers=headers,
    )
    assert product_resp.status_code == 201
    return product_resp.json()["id"]


async def test_checkout_sends_order_confirmation_email(monkeypatch, admin_headers, customer_headers) -> None:
    calls = []
    monkeypatch.setattr(
        "orders.order_service.send_order_confirmation_email",
        lambda order, customer_email: calls.append((order.id, customer_email)),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Kettle", "NOTIF-KETTLE-1", "45.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        assert checkout_resp.status_code == 201
        order_id = checkout_resp.json()["id"]

    assert len(calls) == 1
    sent_order_id, sent_email = calls[0]
    assert str(sent_order_id) == order_id
    assert sent_email == "customer-fixture@example.com"


async def test_marking_shipped_sends_shipping_update_email(
    monkeypatch, admin_headers, customer_headers
) -> None:
    calls = []
    monkeypatch.setattr(
        "orders.order_service.send_shipping_update_email",
        lambda order, customer_email: calls.append((order.id, customer_email, order.tracking_number)),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Teapot", "NOTIF-TEAPOT-1", "35.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        await client.patch(
            f"/api/v1/admin/orders/{order_id}/status",
            json={"status": "shipped", "tracking_number": "TRACK-NOTIF-1"},
            headers=admin_headers,
        )

    assert len(calls) == 1
    sent_order_id, sent_email, tracking_number = calls[0]
    assert str(sent_order_id) == order_id
    assert sent_email == "customer-fixture@example.com"
    assert tracking_number == "TRACK-NOTIF-1"


async def test_marking_processing_does_not_send_shipping_update_email(
    monkeypatch, admin_headers, customer_headers
) -> None:
    calls = []
    monkeypatch.setattr(
        "orders.order_service.send_shipping_update_email",
        lambda order, customer_email: calls.append((order.id, customer_email)),
    )

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Saucer", "NOTIF-SAUCER-1", "15.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        await client.patch(
            f"/api/v1/admin/orders/{order_id}/status",
            json={"status": "processing"},
            headers=admin_headers,
        )

    assert calls == []
