import asyncio
import uuid

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from ai_images import ai_gateway_client, storage
from analytics import analytics_service
from analytics.analytics_schemas import EventCreate
from config import settings
from errors import AppError

# Cheap defense in depth only -- provider-side safety filtering (FR-AI-003) is authoritative.
_DISALLOWED_TERMS = {"nude", "naked", "gore", "nsfw"}


def _validate_prompt(prompt: str) -> None:
    lowered = prompt.lower()
    if any(term in lowered for term in _DISALLOWED_TERMS):
        raise AppError("PROMPT_REJECTED", "This prompt isn't allowed.", 422)


async def generate_image(
    db: AsyncSession, *, user_id: uuid.UUID | None, session_id: str | None, prompt: str
) -> str:
    if user_id is None and not session_id:
        raise AppError("SESSION_REQUIRED", "A session_id is required for guest generation.", 400)

    _validate_prompt(prompt)

    if not settings.ai_gateway_api_key:
        raise AppError("GENERATION_UNAVAILABLE", "AI image generation is not configured.", 503)

    identity = str(user_id) if user_id else session_id

    try:
        b64_json = await ai_gateway_client.generate_image(prompt, user=identity)
    except httpx.HTTPStatusError as exc:
        raise AppError("GENERATION_FAILED", "Image generation failed. Try again.", 502) from exc

    image_url = await asyncio.to_thread(storage.upload_generated_image, b64_json)

    await analytics_service.record_event(
        db,
        user_id,
        EventCreate(event_type="ai_image_generation", payload={"has_account": user_id is not None}),
    )

    return image_url
