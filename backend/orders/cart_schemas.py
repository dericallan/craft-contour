import uuid

from pydantic import BaseModel, Field


class CartItemAdd(BaseModel):
    product_id: uuid.UUID
    variant_id: uuid.UUID | None = None
    quantity: int = Field(gt=0)


class CartItemUpdate(BaseModel):
    quantity: int = Field(gt=0)


class CartItemOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    variant_id: uuid.UUID | None
    product_name: str
    quantity: int
    unit_price: float
    line_total: float


class CartOut(BaseModel):
    id: uuid.UUID
    items: list[CartItemOut]
    subtotal: float


class CartMergeRequest(BaseModel):
    session_id: str
