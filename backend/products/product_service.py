import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from errors import AppError
from models.product import Product, ProductStatus
from models.product_image import ProductImage
from models.product_variant import ProductVariant
from products.product_schemas import ImageIn, ProductCreate, ProductUpdate, SortOption
from products.slugify import slugify


async def _ensure_unique_slug(db: AsyncSession, slug: str, exclude_id: uuid.UUID | None = None) -> str:
    stmt = select(Product).where(Product.slug == slug)
    if exclude_id is not None:
        stmt = stmt.where(Product.id != exclude_id)
    if await db.scalar(stmt) is not None:
        raise AppError("SLUG_TAKEN", f"Slug '{slug}' is already in use.", 409)
    return slug


async def _ensure_unique_sku(db: AsyncSession, sku: str, exclude_id: uuid.UUID | None = None) -> None:
    stmt = select(Product).where(Product.sku == sku)
    if exclude_id is not None:
        stmt = stmt.where(Product.id != exclude_id)
    if await db.scalar(stmt) is not None:
        raise AppError("SKU_TAKEN", f"SKU '{sku}' is already in use.", 409)


async def _ensure_unique_variant_sku(
    db: AsyncSession, sku: str, exclude_product_id: uuid.UUID | None = None
) -> None:
    stmt = select(ProductVariant).where(ProductVariant.sku == sku)
    if exclude_product_id is not None:
        stmt = stmt.where(ProductVariant.product_id != exclude_product_id)
    if await db.scalar(stmt) is not None:
        raise AppError("SKU_TAKEN", f"SKU '{sku}' is already in use.", 409)


def _eager_load(stmt):
    return stmt.options(selectinload(Product.images), selectinload(Product.variants))


async def list_products(
    db: AsyncSession,
    *,
    category: uuid.UUID | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool | None = None,
    q: str | None = None,
    sort: SortOption | None = None,
    page: int = 1,
    page_size: int = 20,
    status: ProductStatus | None = None,
    viewer_is_admin: bool = False,
) -> tuple[list[Product], int]:
    stmt = select(Product)
    count_stmt = select(func.count()).select_from(Product)

    if viewer_is_admin:
        if status is not None:
            stmt = stmt.where(Product.status == status)
            count_stmt = count_stmt.where(Product.status == status)
        # else: admins see every status by default.
    else:
        # Non-admins (or anonymous callers) only ever see live listings,
        # regardless of any status value they pass.
        stmt = stmt.where(Product.status == ProductStatus.ACTIVE)
        count_stmt = count_stmt.where(Product.status == ProductStatus.ACTIVE)

    if category is not None:
        stmt = stmt.where(Product.category_id == category)
        count_stmt = count_stmt.where(Product.category_id == category)
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
        count_stmt = count_stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
        count_stmt = count_stmt.where(Product.price <= max_price)
    if in_stock:
        stmt = stmt.where(Product.stock_quantity > 0)
        count_stmt = count_stmt.where(Product.stock_quantity > 0)

    rank = None
    if q:
        tsquery = func.plainto_tsquery("english", q)
        stmt = stmt.where(Product.search_vector.op("@@")(tsquery))
        count_stmt = count_stmt.where(Product.search_vector.op("@@")(tsquery))
        rank = func.ts_rank(Product.search_vector, tsquery)

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc())
    elif sort == "newest":
        stmt = stmt.order_by(Product.created_at.desc())
    elif rank is not None:
        stmt = stmt.order_by(rank.desc())
    else:
        stmt = stmt.order_by(Product.created_at.desc())

    stmt = _eager_load(stmt).offset((page - 1) * page_size).limit(page_size)

    total = await db.scalar(count_stmt) or 0
    items = list((await db.scalars(stmt)).all())
    return items, total


async def get_product(db: AsyncSession, product_id: uuid.UUID) -> Product:
    stmt = _eager_load(select(Product).where(Product.id == product_id))
    product = await db.scalar(stmt)
    if product is None:
        raise AppError("NOT_FOUND", "Product not found.", 404)
    return product


async def create_product(db: AsyncSession, payload: ProductCreate) -> Product:
    slug = await _ensure_unique_slug(db, payload.slug or slugify(payload.name))
    await _ensure_unique_sku(db, payload.sku)

    product = Product(
        category_id=payload.category_id,
        name=payload.name,
        slug=slug,
        description=payload.description,
        price=payload.price,
        sku=payload.sku,
        stock_quantity=payload.stock_quantity,
        low_stock_threshold=payload.low_stock_threshold,
        status=payload.status,
    )

    for variant in payload.variants:
        await _ensure_unique_variant_sku(db, variant.sku)
        product.variants.append(ProductVariant(**variant.model_dump()))

    for image in payload.images:
        product.images.append(ProductImage(**image.model_dump()))

    db.add(product)
    await db.commit()
    await db.refresh(product, attribute_names=["images", "variants"])
    return product


async def update_product(db: AsyncSession, product_id: uuid.UUID, payload: ProductUpdate) -> Product:
    product = await get_product(db, product_id)
    updates = payload.model_dump(exclude_unset=True, exclude={"variants"})

    if "slug" in updates and updates["slug"] != product.slug:
        updates["slug"] = await _ensure_unique_slug(db, updates["slug"], exclude_id=product_id)
    if "sku" in updates and updates["sku"] != product.sku:
        await _ensure_unique_sku(db, updates["sku"], exclude_id=product_id)

    for field, value in updates.items():
        setattr(product, field, value)

    if payload.variants is not None:
        product.variants.clear()
        for variant in payload.variants:
            await _ensure_unique_variant_sku(db, variant.sku, exclude_product_id=product_id)
            product.variants.append(ProductVariant(**variant.model_dump()))

    await db.commit()
    await db.refresh(product, attribute_names=["images", "variants"])
    return product


async def archive_product(db: AsyncSession, product_id: uuid.UUID) -> None:
    product = await get_product(db, product_id)
    product.status = ProductStatus.ARCHIVED
    await db.commit()


async def add_image(db: AsyncSession, product_id: uuid.UUID, payload: ImageIn) -> ProductImage:
    product = await get_product(db, product_id)
    image = ProductImage(product_id=product.id, url=payload.url, sort_order=payload.sort_order)
    db.add(image)
    await db.commit()
    await db.refresh(image)
    return image
