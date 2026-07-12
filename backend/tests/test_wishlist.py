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


async def test_add_list_remove_wishlist_item(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Sculpture", "WISH-SCULPT-1", "99.00")

        add_resp = await client.post(
            "/api/v1/wishlist/items", json={"product_id": product_id}, headers=customer_headers
        )
        assert add_resp.status_code == 201
        assert len(add_resp.json()["items"]) == 1

        get_resp = await client.get("/api/v1/wishlist", headers=customer_headers)
        assert get_resp.status_code == 200
        assert get_resp.json()["items"][0]["product_id"] == product_id

        remove_resp = await client.delete(
            f"/api/v1/wishlist/items/{product_id}", headers=customer_headers
        )
        assert remove_resp.status_code == 200
        assert remove_resp.json()["items"] == []


async def test_add_wishlist_item_idempotent(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Print", "WISH-PRINT-1", "30.00")

        await client.post(
            "/api/v1/wishlist/items", json={"product_id": product_id}, headers=customer_headers
        )
        second_resp = await client.post(
            "/api/v1/wishlist/items", json={"product_id": product_id}, headers=customer_headers
        )
        assert second_resp.status_code == 201
        assert len(second_resp.json()["items"]) == 1


async def test_wishlist_requires_auth() -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/wishlist")
        assert response.status_code in (401, 403)
