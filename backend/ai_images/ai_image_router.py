from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ai_images import ai_image_service
from ai_images.ai_image_schemas import ImageGenerateOut, ImageGenerateRequest
from authentication.dependencies import get_current_user_optional
from database.session import get_db
from models.user import User

router = APIRouter(tags=["ai-images"])


@router.post("/ai/images/generate", response_model=ImageGenerateOut)
async def generate_image(
    body: ImageGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> ImageGenerateOut:
    image_url = await ai_image_service.generate_image(
        db,
        user_id=current_user.id if current_user else None,
        session_id=body.session_id,
        prompt=body.prompt,
    )
    return ImageGenerateOut(image_url=image_url)
