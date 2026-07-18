import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from errors import AppError
from models.order import Order, OrderStatus
from models.order_item import OrderItem
from models.review import Review
from products.product_service import get_product
from reviews.review_schemas import ReviewCreate


async def _find_proving_order(db: AsyncSession, user_id: uuid.UUID, product_id: uuid.UUID) -> uuid.UUID:
    stmt = (
        select(Order.id)
        .join(OrderItem, OrderItem.order_id == Order.id)
        .where(
            Order.user_id == user_id,
            Order.status == OrderStatus.DELIVERED,
            OrderItem.product_id == product_id,
        )
        .order_by(Order.created_at.desc())
        .limit(1)
    )
    order_id = await db.scalar(stmt)
    if order_id is None:
        raise AppError(
            "REVIEW_NOT_ELIGIBLE", "You can only review products from a delivered order.", 403
        )
    return order_id


async def create_product_review(
    db: AsyncSession, user_id: uuid.UUID, product_id: uuid.UUID, payload: ReviewCreate
) -> Review:
    await get_product(db, product_id)
    order_id = await _find_proving_order(db, user_id, product_id)

    existing = await db.scalar(
        select(Review).where(Review.user_id == user_id, Review.product_id == product_id)
    )
    if existing is not None:
        raise AppError("REVIEW_ALREADY_EXISTS", "You have already reviewed this product.", 409)

    review = Review(
        user_id=user_id,
        product_id=product_id,
        order_id=order_id,
        rating=payload.rating,
        text=payload.text,
    )
    db.add(review)
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise AppError("REVIEW_ALREADY_EXISTS", "You have already reviewed this product.", 409) from exc

    await db.refresh(review)
    return review


async def list_product_reviews(db: AsyncSession, product_id: uuid.UUID) -> list[Review]:
    stmt = (
        select(Review)
        .where(Review.product_id == product_id, Review.is_hidden.is_(False))
        .order_by(Review.created_at.desc())
    )
    return list((await db.scalars(stmt)).all())


async def get_average_rating(db: AsyncSession, product_id: uuid.UUID) -> float | None:
    stmt = select(func.avg(Review.rating)).where(
        Review.product_id == product_id, Review.is_hidden.is_(False)
    )
    average = await db.scalar(stmt)
    return round(float(average), 2) if average is not None else None


async def get_average_ratings(db: AsyncSession, product_ids: list[uuid.UUID]) -> dict[uuid.UUID, float]:
    if not product_ids:
        return {}
    stmt = (
        select(Review.product_id, func.avg(Review.rating))
        .where(Review.product_id.in_(product_ids), Review.is_hidden.is_(False))
        .group_by(Review.product_id)
    )
    rows = (await db.execute(stmt)).all()
    return {product_id: round(float(avg), 2) for product_id, avg in rows}


async def hide_review(db: AsyncSession, review_id: uuid.UUID) -> None:
    review = await db.get(Review, review_id)
    if review is None:
        raise AppError("NOT_FOUND", "Review not found.", 404)
    review.is_hidden = True
    await db.commit()
