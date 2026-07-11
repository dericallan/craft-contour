from httpx import ASGITransport, AsyncClient

from main import app


async def test_create_list_update_delete_category(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        parent_resp = await client.post(
            "/api/v1/categories", json={"name": "Candles"}, headers=admin_headers
        )
        assert parent_resp.status_code == 201
        parent = parent_resp.json()
        assert parent["slug"] == "candles"

        child_resp = await client.post(
            "/api/v1/categories",
            json={"name": "Soy Candles", "parent_id": parent["id"]},
            headers=admin_headers,
        )
        assert child_resp.status_code == 201
        child = child_resp.json()

        list_resp = await client.get("/api/v1/categories")
        assert list_resp.status_code == 200
        categories = list_resp.json()
        candles = next(c for c in categories if c["id"] == parent["id"])
        assert [c["id"] for c in candles["children"]] == [child["id"]]

        update_resp = await client.patch(
            f"/api/v1/categories/{parent['id']}", json={"name": "Candles & Wax"}, headers=admin_headers
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["name"] == "Candles & Wax"

        delete_child_resp = await client.delete(f"/api/v1/categories/{child['id']}", headers=admin_headers)
        assert delete_child_resp.status_code == 204


async def test_duplicate_slug_rejected(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        await client.post("/api/v1/categories", json={"name": "Gifts"}, headers=admin_headers)
        dup_resp = await client.post("/api/v1/categories", json={"name": "Gifts"}, headers=admin_headers)
        assert dup_resp.status_code == 409
        assert dup_resp.json()["error"]["code"] == "SLUG_TAKEN"


async def test_category_write_requires_admin(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/categories", json={"name": "Should Fail"}, headers=customer_headers
        )
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "FORBIDDEN"


async def test_delete_category_blocked_when_products_attached(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_resp = await client.post(
            "/api/v1/categories", json={"name": "Home Decor"}, headers=admin_headers
        )
        category_id = category_resp.json()["id"]

        product_resp = await client.post(
            "/api/v1/products",
            json={
                "category_id": category_id,
                "name": "Woven Basket",
                "price": "24.00",
                "sku": "BASKET-001",
            },
            headers=admin_headers,
        )
        assert product_resp.status_code == 201

        delete_resp = await client.delete(f"/api/v1/categories/{category_id}", headers=admin_headers)
        assert delete_resp.status_code == 409
        assert delete_resp.json()["error"]["code"] == "CATEGORY_IN_USE"
