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


async def test_checkout_creates_pending_order_and_clears_cart(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Wreath", "ORD-WREATH-1", "40.00", stock=5)

        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 2}, headers=customer_headers
        )

        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        assert checkout_resp.status_code == 201
        order = checkout_resp.json()
        assert order["status"] == "pending"
        assert order["subtotal"] == 80.0
        assert order["total"] == 80.0
        assert len(order["items"]) == 1

        cart_resp = await client.get("/api/v1/cart", headers=customer_headers)
        assert cart_resp.json()["items"] == []

        product_resp = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp.json()["stock_quantity"] == 5


async def test_checkout_empty_cart_rejected(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        assert response.status_code == 400
        assert response.json()["error"]["code"] == "EMPTY_CART"


async def test_checkout_insufficient_stock_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Rare Item", "ORD-RARE-1", "10.00", stock=1)

        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 5}, headers=customer_headers
        )

        response = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "OUT_OF_STOCK"


async def test_checkout_with_invalid_coupon_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Ornament", "ORD-ORN-1", "15.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )

        response = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS, "coupon_code": "DOESNOTEXIST"},
            headers=customer_headers,
        )
        assert response.status_code == 409
        assert response.json()["error"]["code"] == "COUPON_INVALID"


async def test_checkout_with_valid_coupon_applies_discount(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Frame", "ORD-FRAME-1", "50.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        await client.post(
            "/api/v1/admin/coupons",
            json={"code": "TENOFF", "discount_type": "fixed", "discount_value": 10},
            headers=admin_headers,
        )

        response = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS, "coupon_code": "TENOFF"},
            headers=customer_headers,
        )
        assert response.status_code == 201
        order = response.json()
        assert order["discount_total"] == 10.0
        assert order["total"] == 40.0


async def test_order_history_and_detail_and_ownership(
    admin_headers, customer_headers, other_customer_headers
) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Mug", "ORD-MUG-1", "12.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        history_resp = await client.get("/api/v1/orders", headers=customer_headers)
        assert history_resp.status_code == 200
        assert order_id in {o["id"] for o in history_resp.json()["items"]}

        detail_resp = await client.get(f"/api/v1/orders/{order_id}", headers=customer_headers)
        assert detail_resp.status_code == 200

        other_resp = await client.get(f"/api/v1/orders/{order_id}", headers=other_customer_headers)
        assert other_resp.status_code == 403

        admin_detail_resp = await client.get(f"/api/v1/orders/{order_id}", headers=admin_headers)
        assert admin_detail_resp.status_code == 200


async def test_cancel_order(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Blanket", "ORD-BLANKET-1", "60.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        cancel_resp = await client.post(f"/api/v1/orders/{order_id}/cancel", headers=customer_headers)
        assert cancel_resp.status_code == 200
        assert cancel_resp.json()["status"] == "cancelled"


async def test_cancel_blocked_after_shipped(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Scarf", "ORD-SCARF-1", "22.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        async with SessionLocal() as session:
            order = await session.get(Order, uuid.UUID(order_id))
            order.status = OrderStatus.SHIPPED
            await session.commit()

        cancel_resp = await client.post(f"/api/v1/orders/{order_id}/cancel", headers=customer_headers)
        assert cancel_resp.status_code == 409
        assert cancel_resp.json()["error"]["code"] == "ORDER_NOT_CANCELLABLE"


async def test_admin_list_filter_and_update_status(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Lantern", "ORD-LANTERN-1", "18.00")
        await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        checkout_resp = await client.post(
            "/api/v1/orders/checkout",
            json={"shipping_address": SHIPPING_ADDRESS},
            headers=customer_headers,
        )
        order_id = checkout_resp.json()["id"]

        list_resp = await client.get(
            "/api/v1/admin/orders", params={"status": "pending"}, headers=admin_headers
        )
        assert list_resp.status_code == 200
        assert order_id in {o["id"] for o in list_resp.json()["items"]}

        update_resp = await client.patch(
            f"/api/v1/admin/orders/{order_id}/status",
            json={"status": "shipped", "tracking_number": "TRACK123"},
            headers=admin_headers,
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["status"] == "shipped"
        assert update_resp.json()["tracking_number"] == "TRACK123"


async def test_checkout_requires_customer_auth() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/orders/checkout", json={"shipping_address": SHIPPING_ADDRESS}
        )
        assert response.status_code in (401, 403)
