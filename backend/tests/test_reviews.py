import uuid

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


async def _create_product(client, headers, name, sku, price):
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
            "stock_quantity": 10,
            "status": "active",
        },
        headers=headers,
    )
    assert product_resp.status_code == 201
    return product_resp.json()["id"]


async def _checkout_and_deliver(client, headers, product_id):
    await client.post("/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=headers)
    resp = await client.post(
        "/api/v1/orders/checkout", json={"shipping_address": SHIPPING_ADDRESS}, headers=headers
    )
    assert resp.status_code == 201
    order_id = resp.json()["id"]

    async with SessionLocal() as session:
        order = await session.get(Order, uuid.UUID(order_id))
        order.status = OrderStatus.DELIVERED
        await session.commit()

    return order_id


async def test_review_without_purchase_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Candle", "REV-CANDLE-1", "20.00")

        resp = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 5, "text": "Great!"},
            headers=customer_headers,
        )
        assert resp.status_code == 403
        assert resp.json()["error"]["code"] == "REVIEW_NOT_ELIGIBLE"


async def test_review_after_delivery_succeeds_and_updates_average(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Soap", "REV-SOAP-1", "10.00")
        await _checkout_and_deliver(client, customer_headers, product_id)

        create_resp = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 4, "text": "Nice scent"},
            headers=customer_headers,
        )
        assert create_resp.status_code == 201
        assert create_resp.json()["rating"] == 4

        list_resp = await client.get(f"/api/v1/products/{product_id}/reviews")
        assert list_resp.status_code == 200
        assert len(list_resp.json()) == 1
        assert list_resp.json()[0]["text"] == "Nice scent"

        product_resp = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp.json()["average_rating"] == 4.0


async def test_duplicate_review_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Mug", "REV-MUG-1", "15.00")
        await _checkout_and_deliver(client, customer_headers, product_id)

        first = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 3, "text": "Fine"},
            headers=customer_headers,
        )
        assert first.status_code == 201

        second = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 5, "text": "Actually great"},
            headers=customer_headers,
        )
        assert second.status_code == 409
        assert second.json()["error"]["code"] == "REVIEW_ALREADY_EXISTS"


async def test_admin_hide_review_excludes_from_list_and_average(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Vase", "REV-VASE-1", "30.00")
        await _checkout_and_deliver(client, customer_headers, product_id)

        create_resp = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 2, "text": "Meh"},
            headers=customer_headers,
        )
        review_id = create_resp.json()["id"]

        hide_resp = await client.delete(f"/api/v1/admin/reviews/{review_id}", headers=admin_headers)
        assert hide_resp.status_code == 204

        list_resp = await client.get(f"/api/v1/products/{product_id}/reviews")
        assert list_resp.json() == []

        product_resp = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp.json()["average_rating"] is None


async def test_hide_review_requires_admin(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Tray", "REV-TRAY-1", "12.00")
        await _checkout_and_deliver(client, customer_headers, product_id)

        create_resp = await client.post(
            f"/api/v1/products/{product_id}/reviews",
            json={"rating": 4},
            headers=customer_headers,
        )
        review_id = create_resp.json()["id"]

        resp = await client.delete(f"/api/v1/admin/reviews/{review_id}", headers=customer_headers)
        assert resp.status_code == 403
        assert resp.json()["error"]["code"] == "FORBIDDEN"
