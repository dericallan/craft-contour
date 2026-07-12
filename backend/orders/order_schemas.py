import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from models.order import OrderStatus


class ShippingAddressIn(BaseModel):
    label: str | None = None
    line1: str
    line2: str | None = None
    city: str
    region: str
    postal_code: str
    country: str


class AddressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    label: str | None
    line1: str
    line2: str | None
    city: str
    region: str
    postal_code: str
    country: str


class CheckoutRequest(BaseModel):
    shipping_address_id: uuid.UUID | None = None
    shipping_address: ShippingAddressIn | None = None
    coupon_code: str | None = None


class OrderItemOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    variant_id: uuid.UUID | None
    product_name: str
    quantity: int
    unit_price: float


class OrderOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    status: OrderStatus
    subtotal: float
    discount_total: float
    shipping_total: float
    total: float
    tracking_number: str | None
    shipping_address: AddressOut
    items: list[OrderItemOut]
    created_at: datetime
    updated_at: datetime


class CheckoutResponse(OrderOut):
    razorpay_order_id: str | None = None
    razorpay_key_id: str | None = None


class PaginatedOrders(BaseModel):
    items: list[OrderOut]
    page: int
    page_size: int
    total: int


class AdminOrderStatusUpdate(BaseModel):
    status: OrderStatus
    tracking_number: str | None = None
