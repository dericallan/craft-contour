from httpx import ASGITransport, AsyncClient

from main import app


async def _create_category(client: AsyncClient, headers: dict[str, str], name: str) -> str:
    response = await client.post("/api/v1/categories", json={"name": name}, headers=headers)
    assert response.status_code == 201
    return response.json()["id"]


async def test_create_product_with_variants_and_images(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Crochet")

        response = await client.post(
            "/api/v1/products",
            json={
                "category_id": category_id,
                "name": "Amigurumi Bear",
                "description": "A hand-crocheted teddy bear.",
                "price": "35.00",
                "sku": "BEAR-001",
                "stock_quantity": 10,
                "status": "active",
                "variants": [
                    {"name": "Small", "sku": "BEAR-001-S", "stock_quantity": 5, "price_delta": 0},
                    {"name": "Large", "sku": "BEAR-001-L", "stock_quantity": 5, "price_delta": 10},
                ],
                "images": [{"url": "https://example.com/bear.jpg", "sort_order": 0}],
            },
            headers=admin_headers,
        )

        assert response.status_code == 201
        body = response.json()
        assert body["slug"] == "amigurumi-bear"
        assert body["average_rating"] is None
        assert {v["sku"] for v in body["variants"]} == {"BEAR-001-S", "BEAR-001-L"}
        assert [img["url"] for img in body["images"]] == ["https://example.com/bear.jpg"]

        detail_resp = await client.get(f"/api/v1/products/{body['id']}")
        assert detail_resp.status_code == 200
        assert len(detail_resp.json()["variants"]) == 2


async def test_update_product_replaces_variants(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Candles")
        create_resp = await client.post(
            "/api/v1/products",
            json={
                "category_id": category_id,
                "name": "Lavender Candle",
                "price": "18.00",
                "sku": "CANDLE-001",
                "variants": [{"name": "8oz", "sku": "CANDLE-001-8", "stock_quantity": 3}],
            },
            headers=admin_headers,
        )
        product_id = create_resp.json()["id"]

        update_resp = await client.patch(
            f"/api/v1/products/{product_id}",
            json={"variants": [{"name": "12oz", "sku": "CANDLE-001-12", "stock_quantity": 7}]},
            headers=admin_headers,
        )

        assert update_resp.status_code == 200
        variants = update_resp.json()["variants"]
        assert [v["sku"] for v in variants] == ["CANDLE-001-12"]


async def test_list_filters_search_sort_and_pagination(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Gift Hampers")

        async def make_product(name: str, price: str, stock: int, description: str = "") -> str:
            resp = await client.post(
                "/api/v1/products",
                json={
                    "category_id": category_id,
                    "name": name,
                    "description": description,
                    "price": price,
                    "sku": f"SKU-{name.replace(' ', '-')}",
                    "stock_quantity": stock,
                    "status": "active",
                },
                headers=admin_headers,
            )
            assert resp.status_code == 201
            return resp.json()["id"]

        await make_product("Rose Gift Hamper", "50.00", 0, "A romantic rose-scented hamper.")
        await make_product("Birthday Hamper", "30.00", 5, "Balloons and treats.")
        await make_product("Spa Hamper", "40.00", 2, "Relaxing spa essentials.")

        in_stock_resp = await client.get("/api/v1/products", params={"in_stock": True})
        assert in_stock_resp.status_code == 200
        in_stock_names = {p["name"] for p in in_stock_resp.json()["items"]}
        assert "Rose Gift Hamper" not in in_stock_names
        assert {"Birthday Hamper", "Spa Hamper"} <= in_stock_names

        price_resp = await client.get("/api/v1/products", params={"min_price": 35, "max_price": 45})
        assert [p["name"] for p in price_resp.json()["items"]] == ["Spa Hamper"]

        search_resp = await client.get("/api/v1/products", params={"q": "rose"})
        search_names = {p["name"] for p in search_resp.json()["items"]}
        assert search_names == {"Rose Gift Hamper"}

        sort_resp = await client.get("/api/v1/products", params={"sort": "price_asc"})
        prices = [float(p["price"]) for p in sort_resp.json()["items"]]
        assert prices == sorted(prices)

        page_resp = await client.get("/api/v1/products", params={"page": 1, "page_size": 2})
        page_body = page_resp.json()
        assert page_body["total"] == 3
        assert len(page_body["items"]) == 2


async def test_archive_hides_product_from_public_listing(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Artificial Flowers")
        create_resp = await client.post(
            "/api/v1/products",
            json={
                "category_id": category_id,
                "name": "Silk Peony",
                "price": "12.00",
                "sku": "PEONY-001",
                "status": "active",
            },
            headers=admin_headers,
        )
        product_id = create_resp.json()["id"]

        archive_resp = await client.delete(f"/api/v1/products/{product_id}", headers=admin_headers)
        assert archive_resp.status_code == 204

        list_resp = await client.get("/api/v1/products")
        assert product_id not in {p["id"] for p in list_resp.json()["items"]}

        detail_resp = await client.get(f"/api/v1/products/{product_id}")
        assert detail_resp.status_code == 200
        assert detail_resp.json()["status"] == "archived"


async def test_product_write_requires_admin(customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/products",
            json={
                "category_id": "00000000-0000-0000-0000-000000000000",
                "name": "Should Fail",
                "price": "1.00",
                "sku": "FAIL-001",
            },
            headers=customer_headers,
        )
        assert response.status_code == 403
        assert response.json()["error"]["code"] == "FORBIDDEN"


async def test_draft_products_visible_to_admin_only(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Drafts")
        create_resp = await client.post(
            "/api/v1/products",
            json={
                "category_id": category_id,
                "name": "Unpublished Wreath",
                "price": "22.00",
                "sku": "WREATH-DRAFT-001",
            },
            headers=admin_headers,
        )
        assert create_resp.status_code == 201
        assert create_resp.json()["status"] == "draft"
        product_id = create_resp.json()["id"]

        anon_resp = await client.get("/api/v1/products")
        assert product_id not in {p["id"] for p in anon_resp.json()["items"]}

        admin_list_resp = await client.get("/api/v1/products", headers=admin_headers)
        assert product_id in {p["id"] for p in admin_list_resp.json()["items"]}

        admin_active_only_resp = await client.get(
            "/api/v1/products", params={"status": "active"}, headers=admin_headers
        )
        assert product_id not in {p["id"] for p in admin_active_only_resp.json()["items"]}


async def test_duplicate_sku_rejected(admin_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        category_id = await _create_category(client, admin_headers, "Home Decor Dup")
        payload = {
            "category_id": category_id,
            "name": "Vase",
            "price": "20.00",
            "sku": "VASE-001",
        }
        first_resp = await client.post("/api/v1/products", json=payload, headers=admin_headers)
        assert first_resp.status_code == 201

        dup_payload = {**payload, "name": "Vase 2"}
        dup_resp = await client.post("/api/v1/products", json=dup_payload, headers=admin_headers)
        assert dup_resp.status_code == 409
        assert dup_resp.json()["error"]["code"] == "SKU_TAKEN"
