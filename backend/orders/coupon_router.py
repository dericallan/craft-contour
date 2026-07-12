import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user, require_role
from database.session import get_db
from models.user import User, UserRole
from orders import coupon_service
from orders.coupon_schemas import (
    CouponCreate,
    CouponOut,
    CouponUpdate,
    CouponValidateRequest,
    CouponValidateResponse,
)

router = APIRouter(tags=["coupons"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.post("/coupons/validate", response_model=CouponValidateResponse)
async def validate_coupon(
    body: CouponValidateRequest,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> CouponValidateResponse:
    coupon, discount = await coupon_service.validate_coupon(db, body.code, body.cart_total)
    return CouponValidateResponse(code=coupon.code, discount_amount=discount)


@router.post("/admin/coupons", response_model=CouponOut, status_code=status.HTTP_201_CREATED)
async def create_coupon(
    body: CouponCreate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> CouponOut:
    return await coupon_service.create_coupon(db, body)


@router.get("/admin/coupons", response_model=list[CouponOut])
async def list_coupons(
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> list[CouponOut]:
    coupons = await coupon_service.list_coupons(db)
    return [CouponOut.model_validate(c) for c in coupons]


@router.patch("/admin/coupons/{coupon_id}", response_model=CouponOut)
async def update_coupon(
    coupon_id: uuid.UUID,
    body: CouponUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> CouponOut:
    return await coupon_service.update_coupon(db, coupon_id, body)
