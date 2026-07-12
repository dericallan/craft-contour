import uuid
from datetime import datetime

from pydantic import BaseModel


class WishlistItemAdd(BaseModel):
    product_id: uuid.UUID


class WishlistItemOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    price: float
    created_at: datetime


class WishlistOut(BaseModel):
    id: uuid.UUID
    items: list[WishlistItemOut]
