from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from analytics import analytics_service
from analytics.analytics_schemas import EventCreate
from authentication.dependencies import get_current_user_optional
from database.session import get_db
from models.user import User

router = APIRouter(tags=["analytics"])


@router.post("/analytics/events", status_code=status.HTTP_202_ACCEPTED)
async def create_event(
    body: EventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> None:
    await analytics_service.record_event(db, current_user.id if current_user else None, body)
