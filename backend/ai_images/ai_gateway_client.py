import httpx

from config import settings


async def generate_image(prompt: str, *, user: str) -> str:
    """Calls AI Gateway's OpenAI-compatible /images/generations endpoint. Returns a base64 PNG."""
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            f"{settings.ai_gateway_base_url}/images/generations",
            headers={"Authorization": f"Bearer {settings.ai_gateway_api_key}"},
            json={
                "model": settings.ai_gateway_image_model,
                "prompt": prompt,
                "n": 1,
                "response_format": "b64_json",
                "providerOptions": {
                    "gateway": {
                        "models": [settings.ai_gateway_image_model_fallback],
                        "user": user,
                        "tags": ["feature:ai-image-generation"],
                    }
                },
            },
        )
        response.raise_for_status()
        return response.json()["data"][0]["b64_json"]
