import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from models.coupon import DiscountType


class CouponCreate(BaseModel):
    code: str
    discount_type: DiscountType
    discount_value: float
    min_order_value: float | None = None
    usage_limit: int | None = None
    expires_at: datetime | None = None
    is_active: bool = True


class CouponUpdate(BaseModel):
    discount_type: DiscountType | None = None
    discount_value: float | None = None
    min_order_value: float | None = None
    usage_limit: int | None = None
    expires_at: datetime | None = None
    is_active: bool | None = None


class CouponOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    discount_type: DiscountType
    discount_value: float
    min_order_value: float | None
    usage_limit: int | None
    times_used: int
    expires_at: datetime | None
    is_active: bool


class CouponValidateRequest(BaseModel):
    code: str
    cart_total: float


class CouponValidateResponse(BaseModel):
    code: str
    discount_amount: float
