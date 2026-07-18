import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user_optional, require_role
from database.session import get_db
from models.product import ProductStatus
from models.user import User, UserRole
from products import product_service
from products.product_schemas import (
    ImageIn,
    ImageOut,
    PaginatedProducts,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    SortOption,
)
from reviews import review_service

router = APIRouter(prefix="/products", tags=["products"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)
_ADMIN_ROLES = {UserRole.ADMIN, UserRole.SUPER_ADMIN}


@router.get("", response_model=PaginatedProducts)
async def list_products(
    category: uuid.UUID | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool | None = None,
    q: str | None = None,
    sort: SortOption | None = None,
    status_filter: ProductStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> PaginatedProducts:
    viewer_is_admin = current_user is not None and current_user.role in _ADMIN_ROLES
    items, total = await product_service.list_products(
        db,
        category=category,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        q=q,
        sort=sort,
        page=page,
        page_size=page_size,
        status=status_filter,
        viewer_is_admin=viewer_is_admin,
    )
    ratings = await review_service.get_average_ratings(db, [item.id for item in items])
    out_items = []
    for item in items:
        out = ProductOut.model_validate(item)
        out.average_rating = ratings.get(item.id)
        out_items.append(out)
    return PaginatedProducts(items=out_items, page=page, page_size=page_size, total=total)


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(product_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> ProductOut:
    product = await product_service.get_product(db, product_id)
    out = ProductOut.model_validate(product)
    out.average_rating = await review_service.get_average_rating(db, product_id)
    return out


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
async def create_product(
    body: ProductCreate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> ProductOut:
    product = await product_service.create_product(db, body)
    return ProductOut.model_validate(product)


@router.patch("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: uuid.UUID,
    body: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> ProductOut:
    product = await product_service.update_product(db, product_id, body)
    return ProductOut.model_validate(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def archive_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> None:
    await product_service.archive_product(db, product_id)


@router.post("/{product_id}/images", response_model=ImageOut, status_code=status.HTTP_201_CREATED)
async def add_product_image(
    product_id: uuid.UUID,
    body: ImageIn,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> ImageOut:
    image = await product_service.add_image(db, product_id, body)
    return ImageOut.model_validate(image)
