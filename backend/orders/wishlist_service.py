import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from errors import AppError
from models.product import Product
from models.wishlist import Wishlist
from models.wishlist_item import WishlistItem
from orders.wishlist_schemas import WishlistItemOut, WishlistOut


async def get_or_create_wishlist(db: AsyncSession, user_id: uuid.UUID) -> Wishlist:
    stmt = select(Wishlist).where(Wishlist.user_id == user_id).options(selectinload(Wishlist.items))
    wishlist = await db.scalar(stmt)
    if wishlist is None:
        wishlist = Wishlist(user_id=user_id)
        db.add(wishlist)
        await db.commit()
        await db.refresh(wishlist, attribute_names=["items"])
    return wishlist


async def add_item(db: AsyncSession, wishlist: Wishlist, product_id: uuid.UUID) -> Wishlist:
    product = await db.get(Product, product_id)
    if product is None:
        raise AppError("NOT_FOUND", "Product not found.", 404)

    if not any(item.product_id == product_id for item in wishlist.items):
        wishlist.items.append(WishlistItem(product_id=product_id))
        await db.commit()
        await db.refresh(wishlist, attribute_names=["items"])
    return wishlist


async def remove_item(db: AsyncSession, wishlist: Wishlist, product_id: uuid.UUID) -> Wishlist:
    item = next((i for i in wishlist.items if i.product_id == product_id), None)
    if item is not None:
        wishlist.items.remove(item)
        await db.commit()
        await db.refresh(wishlist, attribute_names=["items"])
    return wishlist


async def to_wishlist_out(db: AsyncSession, wishlist: Wishlist) -> WishlistOut:
    item_outs = []
    for item in wishlist.items:
        product = await db.get(Product, item.product_id)
        item_outs.append(
            WishlistItemOut(
                id=item.id,
                product_id=item.product_id,
                product_name=product.name if product else "Unknown product",
                price=float(product.price) if product else 0.0,
                created_at=item.created_at,
            )
        )
    return WishlistOut(id=wishlist.id, items=item_outs)
