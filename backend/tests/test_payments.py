import hashlib
import hmac
import json
import uuid

from httpx import ASGITransport, AsyncClient

from config import settings
from database.session import SessionLocal
from main import app
from models.order import Order, OrderStatus
from orders import razorpay_client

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


async def _checkout(client, headers, product_id, quantity=1):
    await client.post(
        "/api/v1/cart/items", json={"product_id": product_id, "quantity": quantity}, headers=headers
    )
    resp = await client.post(
        "/api/v1/orders/checkout", json={"shipping_address": SHIPPING_ADDRESS}, headers=headers
    )
    assert resp.status_code == 201
    return resp.json()


def _configure_gateway(monkeypatch, razorpay_order_id="order_TEST123"):
    monkeypatch.setattr(settings, "razorpay_key_id", "rzp_test_key")
    monkeypatch.setattr(settings, "razorpay_key_secret", "rzp_test_secret")
    monkeypatch.setattr(settings, "razorpay_webhook_secret", "whsec_test")

    async def fake_create_order(amount, receipt):
        return {"id": razorpay_order_id, "amount": round(amount * 100), "currency": "INR"}

    monkeypatch.setattr(razorpay_client, "create_order", fake_create_order)


def _sign(body: bytes) -> str:
    return hmac.new(settings.razorpay_webhook_secret.encode(), body, hashlib.sha256).hexdigest()


def _webhook_body(event: str, gateway_order_id: str, gateway_payment_id: str) -> bytes:
    return json.dumps(
        {
            "event": event,
            "payload": {"payment": {"entity": {"id": gateway_payment_id, "order_id": gateway_order_id}}},
        }
    ).encode()


async def test_checkout_creates_gateway_order_when_configured(
    monkeypatch, admin_headers, customer_headers
) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_TEST123")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Candle", "PAY-CANDLE-1", "25.00")
        order = await _checkout(client, customer_headers, product_id)
        assert order["razorpay_order_id"] == "order_TEST123"
        assert order["razorpay_key_id"] == "rzp_test_key"


async def test_checkout_skips_gateway_when_not_configured(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Soap", "PAY-SOAP-1", "8.00")
        order = await _checkout(client, customer_headers, product_id)
        assert order["razorpay_order_id"] is None


async def test_webhook_rejects_invalid_signature(monkeypatch) -> None:
    monkeypatch.setattr(settings, "razorpay_webhook_secret", "whsec_test")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/payments/webhook",
            content=b'{"event": "payment.captured"}',
            headers={"X-Razorpay-Signature": "bad-signature"},
        )
        assert response.status_code == 400
        assert response.json()["error"]["code"] == "INVALID_SIGNATURE"


async def test_webhook_captured_marks_order_paid_and_decrements_stock(
    monkeypatch, admin_headers, customer_headers
) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_CAP1")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Vase", "PAY-VASE-1", "30.00", stock=5)
        order = await _checkout(client, customer_headers, product_id, quantity=2)
        order_id = order["id"]

        body = _webhook_body("payment.captured", "order_CAP1", "pay_CAP1")
        response = await client.post(
            "/api/v1/payments/webhook", content=body, headers={"X-Razorpay-Signature": _sign(body)}
        )
        assert response.status_code == 200

        detail_resp = await client.get(f"/api/v1/orders/{order_id}", headers=customer_headers)
        assert detail_resp.json()["status"] == "paid"

        product_resp = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp.json()["stock_quantity"] == 3

        payment_resp = await client.get(f"/api/v1/orders/{order_id}/payment", headers=customer_headers)
        assert payment_resp.status_code == 200
        assert payment_resp.json()["status"] == "succeeded"


async def test_webhook_failed_marks_payment_failed_order_stays_pending(
    monkeypatch, admin_headers, customer_headers
) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_FAIL1")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Bowl", "PAY-BOWL-1", "12.00")
        order = await _checkout(client, customer_headers, product_id)
        order_id = order["id"]

        body = _webhook_body("payment.failed", "order_FAIL1", "pay_FAIL1")
        response = await client.post(
            "/api/v1/payments/webhook", content=body, headers={"X-Razorpay-Signature": _sign(body)}
        )
        assert response.status_code == 200

        detail_resp = await client.get(f"/api/v1/orders/{order_id}", headers=customer_headers)
        assert detail_resp.json()["status"] == "pending"

        payment_resp = await client.get(f"/api/v1/orders/{order_id}/payment", headers=customer_headers)
        assert payment_resp.json()["status"] == "failed"


async def test_payment_status_ownership(
    monkeypatch, admin_headers, customer_headers, other_customer_headers
) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_OWN1")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Pen", "PAY-PEN-1", "5.00")
        order = await _checkout(client, customer_headers, product_id)
        order_id = order["id"]

        other_resp = await client.get(f"/api/v1/orders/{order_id}/payment", headers=other_customer_headers)
        assert other_resp.status_code == 403

        admin_resp = await client.get(f"/api/v1/orders/{order_id}/payment", headers=admin_headers)
        assert admin_resp.status_code == 200


async def test_refund_restores_stock_before_shipment(monkeypatch, admin_headers, customer_headers) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_REF1")

    async def fake_refund(gateway_payment_id, amount):
        return {"id": "rfnd_1", "amount": round(amount * 100)}

    monkeypatch.setattr(razorpay_client, "refund_payment", fake_refund)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Basket", "PAY-BASKET-1", "20.00", stock=10)
        order = await _checkout(client, customer_headers, product_id, quantity=3)
        order_id = order["id"]

        body = _webhook_body("payment.captured", "order_REF1", "pay_REF1")
        await client.post(
            "/api/v1/payments/webhook", content=body, headers={"X-Razorpay-Signature": _sign(body)}
        )

        product_resp = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp.json()["stock_quantity"] == 7

        refund_resp = await client.post(f"/api/v1/orders/{order_id}/refund", headers=admin_headers)
        assert refund_resp.status_code == 200
        assert refund_resp.json()["status"] == "refunded"

        product_resp2 = await client.get(f"/api/v1/products/{product_id}")
        assert product_resp2.json()["stock_quantity"] == 10

        payment_resp = await client.get(f"/api/v1/orders/{order_id}/payment", headers=admin_headers)
        assert payment_resp.json()["status"] == "refunded"


async def test_refund_does_not_restore_stock_after_shipped(
    monkeypatch, admin_headers, customer_headers
) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_REF2")

    async def fake_refund(gateway_payment_id, amount):
        return {"id": "rfnd_2", "amount": round(amount * 100)}

    monkeypatch.setattr(razorpay_client, "refund_payment", fake_refund)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Tray", "PAY-TRAY-1", "20.00", stock=10)
        order = await _checkout(client, customer_headers, product_id, quantity=2)
        order_id = order["id"]

        body = _webhook_body("payment.captured", "order_REF2", "pay_REF2")
        await client.post(
            "/api/v1/payments/webhook", content=body, headers={"X-Razorpay-Signature": _sign(body)}
        )

        async with SessionLocal() as session:
            order_row = await session.get(Order, uuid.UUID(order_id))
            order_row.status = OrderStatus.SHIPPED
            await session.commit()

        product_before = await client.get(f"/api/v1/products/{product_id}")
        stock_before_refund = product_before.json()["stock_quantity"]

        refund_resp = await client.post(f"/api/v1/orders/{order_id}/refund", headers=admin_headers)
        assert refund_resp.status_code == 200
        assert refund_resp.json()["status"] == "refunded"

        product_after = await client.get(f"/api/v1/products/{product_id}")
        assert product_after.json()["stock_quantity"] == stock_before_refund


async def test_refund_is_admin_only(monkeypatch, admin_headers, customer_headers) -> None:
    _configure_gateway(monkeypatch, razorpay_order_id="order_REF3")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Clock", "PAY-CLOCK-1", "40.00")
        order = await _checkout(client, customer_headers, product_id)
        order_id = order["id"]

        response = await client.post(f"/api/v1/orders/{order_id}/refund", headers=customer_headers)
        assert response.status_code == 403


async def test_refund_without_successful_payment_rejected(admin_headers, customer_headers) -> None:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        product_id = await _create_product(client, admin_headers, "Mirror", "PAY-MIRROR-1", "15.00")
        order = await _checkout(client, customer_headers, product_id)
        order_id = order["id"]

        response = await client.post(f"/api/v1/orders/{order_id}/refund", headers=admin_headers)
        assert response.status_code == 404
