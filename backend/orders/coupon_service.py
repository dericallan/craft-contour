import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from errors import AppError
from models.coupon import Coupon, DiscountType
from orders.coupon_schemas import CouponCreate, CouponUpdate


async def list_coupons(db: AsyncSession) -> list[Coupon]:
    result = await db.scalars(select(Coupon))
    return list(result.all())


async def get_coupon(db: AsyncSession, coupon_id: uuid.UUID) -> Coupon:
    coupon = await db.get(Coupon, coupon_id)
    if coupon is None:
        raise AppError("NOT_FOUND", "Coupon not found.", 404)
    return coupon


async def create_coupon(db: AsyncSession, payload: CouponCreate) -> Coupon:
    existing = await db.scalar(select(Coupon).where(Coupon.code == payload.code))
    if existing is not None:
        raise AppError("COUPON_CODE_TAKEN", f"Coupon code '{payload.code}' already exists.", 409)

    coupon = Coupon(**payload.model_dump())
    db.add(coupon)
    await db.commit()
    await db.refresh(coupon)
    return coupon


async def update_coupon(db: AsyncSession, coupon_id: uuid.UUID, payload: CouponUpdate) -> Coupon:
    coupon = await get_coupon(db, coupon_id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(coupon, field, value)
    await db.commit()
    await db.refresh(coupon)
    return coupon


def _compute_discount(coupon: Coupon, cart_total: float) -> float:
    if coupon.discount_type == DiscountType.PERCENTAGE:
        return round(cart_total * float(coupon.discount_value) / 100, 2)
    return min(float(coupon.discount_value), cart_total)


async def validate_coupon(db: AsyncSession, code: str, cart_total: float) -> tuple[Coupon, float]:
    coupon = await db.scalar(select(Coupon).where(Coupon.code == code))
    if coupon is None or not coupon.is_active:
        raise AppError("COUPON_INVALID", "This coupon code is not valid.", 409)
    if coupon.expires_at is not None and coupon.expires_at < datetime.now(timezone.utc):
        raise AppError("COUPON_INVALID", "This coupon has expired.", 409)
    if coupon.usage_limit is not None and coupon.times_used >= coupon.usage_limit:
        raise AppError("COUPON_INVALID", "This coupon has reached its usage limit.", 409)
    if coupon.min_order_value is not None and cart_total < float(coupon.min_order_value):
        raise AppError(
            "COUPON_INVALID", f"This coupon requires a minimum order of {coupon.min_order_value}.", 409
        )

    return coupon, _compute_discount(coupon, cart_total)
