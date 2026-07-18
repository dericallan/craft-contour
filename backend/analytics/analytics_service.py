import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from analytics.analytics_schemas import EventCreate
from models.analytics_event import AnalyticsEvent


async def record_event(db: AsyncSession, user_id: uuid.UUID | None, payload: EventCreate) -> None:
    event = AnalyticsEvent(user_id=user_id, event_type=payload.event_type, payload=payload.payload)
    db.add(event)
    await db.commit()
