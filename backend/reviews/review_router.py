import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user, require_role
from database.session import get_db
from models.user import User, UserRole
from reviews import review_service
from reviews.review_schemas import ReviewCreate, ReviewOut

router = APIRouter(tags=["reviews"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.get("/products/{product_id}/reviews", response_model=list[ReviewOut])
async def list_product_reviews(
    product_id: uuid.UUID, db: AsyncSession = Depends(get_db)
) -> list[ReviewOut]:
    reviews = await review_service.list_product_reviews(db, product_id)
    return [ReviewOut.model_validate(r) for r in reviews]


@router.post(
    "/products/{product_id}/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED
)
async def create_product_review(
    product_id: uuid.UUID,
    body: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReviewOut:
    review = await review_service.create_product_review(db, current_user.id, product_id, body)
    return ReviewOut.model_validate(review)


@router.delete("/admin/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def hide_review(
    review_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> None:
    await review_service.hide_review(db, review_id)
