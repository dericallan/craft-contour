import httpx
from httpx import ASGITransport, AsyncClient

from ai_images import ai_gateway_client, storage
from config import settings
from main import app

_FAKE_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="


def _configure_gateway(monkeypatch, image_url="https://bucket.example/generated/test.png"):
    monkeypatch.setattr(settings, "ai_gateway_api_key", "gw_test_key")

    async def fake_generate_image(prompt, *, user):
        return _FAKE_PNG_B64

    monkeypatch.setattr(ai_gateway_client, "generate_image", fake_generate_image)
    monkeypatch.setattr(storage, "upload_generated_image", lambda b64_json: image_url)


async def test_generate_image_requires_session_for_guest(monkeypatch):
    _configure_gateway(monkeypatch)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/api/v1/ai/images/generate", json={"prompt": "a ceramic mug"})
    assert resp.status_code == 400
    assert resp.json()["error"]["code"] == "SESSION_REQUIRED"


async def test_generate_image_guest_with_session_succeeds(monkeypatch):
    _configure_gateway(monkeypatch)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/ai/images/generate",
            json={"prompt": "a ceramic mug", "session_id": "guest-session-123"},
        )
    assert resp.status_code == 200
    assert resp.json()["image_url"] == "https://bucket.example/generated/test.png"


async def test_generate_image_logged_in_succeeds(monkeypatch, customer_headers):
    _configure_gateway(monkeypatch)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/ai/images/generate", json={"prompt": "a ceramic mug"}, headers=customer_headers
        )
    assert resp.status_code == 200
    assert resp.json()["image_url"] == "https://bucket.example/generated/test.png"


async def test_generate_image_rejects_disallowed_prompt(monkeypatch):
    _configure_gateway(monkeypatch)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/ai/images/generate",
            json={"prompt": "nude figurine", "session_id": "guest-session-123"},
        )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "PROMPT_REJECTED"


async def test_generate_image_unconfigured_returns_503():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/ai/images/generate",
            json={"prompt": "a ceramic mug", "session_id": "guest-session-123"},
        )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "GENERATION_UNAVAILABLE"


async def test_generate_image_gateway_failure_maps_to_502(monkeypatch):
    _configure_gateway(monkeypatch)

    async def failing_generate_image(prompt, *, user):
        request = httpx.Request("POST", "https://ai-gateway.vercel.sh/v1/images/generations")
        response = httpx.Response(502, request=request)
        raise httpx.HTTPStatusError("upstream error", request=request, response=response)

    monkeypatch.setattr(ai_gateway_client, "generate_image", failing_generate_image)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post(
            "/api/v1/ai/images/generate",
            json={"prompt": "a ceramic mug", "session_id": "guest-session-123"},
        )
    assert resp.status_code == 502
    assert resp.json()["error"]["code"] == "GENERATION_FAILED"
