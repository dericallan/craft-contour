from httpx import ASGITransport, AsyncClient

from main import app


async def _create_product(client, headers, name, sku, price):
    category_resp = await client.post(
        "/api/v1/categories", json={"name": f"{name} Category"}, headers=headers
    )
    category_id = category_resp.json()["id"]
    product_resp = await client.post(
        "/api/v1/products",
        json={"category_id": category_id, "name": name, "price": price, "sku": sku, "status": "active"},
        headers=headers,
    )
    assert product_resp.status_code == 201
    return product_resp.json()["id"]


async def test_guest_cart_add_update_remove(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Candle", "CART-CANDLE-1", "15.00")

        session_id = "guest-session-1"
        add_resp = await client.post(
            "/api/v1/cart/items",
            params={"session_id": session_id},
            json={"product_id": product_id, "quantity": 2},
        )
        assert add_resp.status_code == 201
        cart = add_resp.json()
        assert cart["subtotal"] == 30.0
        item_id = cart["items"][0]["id"]

        update_resp = await client.patch(
            f"/api/v1/cart/items/{item_id}",
            params={"session_id": session_id},
            json={"quantity": 3},
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["subtotal"] == 45.0

        remove_resp = await client.delete(
            f"/api/v1/cart/items/{item_id}", params={"session_id": session_id}
        )
        assert remove_resp.status_code == 200
        assert remove_resp.json()["items"] == []


async def test_cart_requires_session_id_for_guest() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/cart")
        assert response.status_code == 400
        assert response.json()["error"]["code"] == "SESSION_REQUIRED"


async def test_customer_cart_add_item(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Vase", "CART-VASE-1", "20.00")

        add_resp = await client.post(
            "/api/v1/cart/items", json={"product_id": product_id, "quantity": 1}, headers=customer_headers
        )
        assert add_resp.status_code == 201

        get_resp = await client.get("/api/v1/cart", headers=customer_headers)
        assert get_resp.status_code == 200
        assert len(get_resp.json()["items"]) == 1


async def test_cart_merge_on_login(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Basket", "CART-BASKET-1", "25.00")

        session_id = "guest-session-merge"
        await client.post(
            "/api/v1/cart/items",
            params={"session_id": session_id},
            json={"product_id": product_id, "quantity": 2},
        )

        merge_resp = await client.post(
            "/api/v1/cart/merge", json={"session_id": session_id}, headers=customer_headers
        )
        assert merge_resp.status_code == 200
        merged_cart = merge_resp.json()
        assert len(merged_cart["items"]) == 1
        assert merged_cart["items"][0]["quantity"] == 2

        guest_get = await client.get("/api/v1/cart", params={"session_id": session_id})
        assert guest_get.json()["items"] == []
