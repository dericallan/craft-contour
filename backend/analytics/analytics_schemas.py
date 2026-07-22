from typing import Any, Literal

from pydantic import BaseModel

EventType = Literal["product_view", "add_to_cart", "checkout_start", "purchase", "ai_image_generation"]


class EventCreate(BaseModel):
    event_type: EventType
    payload: dict[str, Any] | None = None
