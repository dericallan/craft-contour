import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from models.product import ProductStatus


class VariantIn(BaseModel):
    name: str
    sku: str
    stock_quantity: int = 0
    price_delta: float = 0


class VariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    sku: str
    stock_quantity: int
    price_delta: float


class ImageIn(BaseModel):
    url: str
    sort_order: int = 0


class ImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    sort_order: int


class ProductCreate(BaseModel):
    category_id: uuid.UUID
    name: str
    slug: str | None = None
    description: str | None = None
    price: float
    sku: str
    stock_quantity: int = 0
    low_stock_threshold: int = 5
    status: ProductStatus = ProductStatus.DRAFT
    variants: list[VariantIn] = Field(default_factory=list)
    images: list[ImageIn] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    category_id: uuid.UUID | None = None
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    price: float | None = None
    sku: str | None = None
    stock_quantity: int | None = None
    low_stock_threshold: int | None = None
    status: ProductStatus | None = None
    variants: list[VariantIn] | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    slug: str
    description: str | None
    price: float
    sku: str
    stock_quantity: int
    low_stock_threshold: int
    status: ProductStatus
    images: list[ImageOut]
    variants: list[VariantOut]
    # Reviews (Phase 10) don't exist yet -- always null for now, an honest
    # "no data yet" rather than a fake value.
    average_rating: float | None = None
    created_at: datetime
    updated_at: datetime


class PaginatedProducts(BaseModel):
    items: list[ProductOut]
    page: int
    page_size: int
    total: int


SortOption = Literal["price_asc", "price_desc", "newest"]
