import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from errors import AppError
from models.category import Category
from models.product import Product
from products.category_schemas import CategoryCreate, CategoryUpdate
from products.slugify import slugify


async def _ensure_unique_slug(db: AsyncSession, slug: str, exclude_id: uuid.UUID | None = None) -> str:
    stmt = select(Category).where(Category.slug == slug)
    if exclude_id is not None:
        stmt = stmt.where(Category.id != exclude_id)
    existing = await db.scalar(stmt)
    if existing is not None:
        raise AppError("SLUG_TAKEN", f"Slug '{slug}' is already in use.", 409)
    return slug


async def list_categories(db: AsyncSession) -> list[Category]:
    result = await db.scalars(select(Category))
    return list(result.all())


async def get_category(db: AsyncSession, category_id: uuid.UUID) -> Category:
    category = await db.get(Category, category_id)
    if category is None:
        raise AppError("NOT_FOUND", "Category not found.", 404)
    return category


async def create_category(db: AsyncSession, payload: CategoryCreate) -> Category:
    slug = await _ensure_unique_slug(db, payload.slug or slugify(payload.name))
    category = Category(name=payload.name, slug=slug, parent_id=payload.parent_id)
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


async def update_category(db: AsyncSession, category_id: uuid.UUID, payload: CategoryUpdate) -> Category:
    category = await get_category(db, category_id)
    updates = payload.model_dump(exclude_unset=True)

    if "slug" in updates and updates["slug"] != category.slug:
        updates["slug"] = await _ensure_unique_slug(db, updates["slug"], exclude_id=category_id)

    for field, value in updates.items():
        setattr(category, field, value)

    await db.commit()
    await db.refresh(category)
    return category


async def delete_category(db: AsyncSession, category_id: uuid.UUID) -> None:
    category = await get_category(db, category_id)

    product_count = await db.scalar(
        select(func.count()).select_from(Product).where(Product.category_id == category_id)
    )
    if product_count:
        raise AppError("CATEGORY_IN_USE", "Cannot delete a category with products attached.", 409)

    await db.delete(category)
    await db.commit()
