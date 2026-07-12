import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from errors import AppError
from models.cart import Cart
from models.cart_item import CartItem
from models.product import Product
from models.product_variant import ProductVariant
from models.user import User
from orders.cart_schemas import CartItemOut, CartOut


async def get_or_create_cart(
    db: AsyncSession, *, user_id: uuid.UUID | None, session_id: str | None
) -> Cart:
    if user_id is not None:
        stmt = select(Cart).where(Cart.user_id == user_id).options(selectinload(Cart.items))
        cart = await db.scalar(stmt)
        if cart is None:
            cart = Cart(user_id=user_id)
            db.add(cart)
            await db.commit()
            await db.refresh(cart, attribute_names=["items"])
        return cart

    if not session_id:
        raise AppError("SESSION_REQUIRED", "A session_id is required for a guest cart.", 400)

    stmt = (
        select(Cart)
        .where(Cart.session_id == session_id, Cart.user_id.is_(None))
        .options(selectinload(Cart.items))
    )
    cart = await db.scalar(stmt)
    if cart is None:
        cart = Cart(session_id=session_id)
        db.add(cart)
        await db.commit()
        await db.refresh(cart, attribute_names=["items"])
    return cart


async def _validate_product_and_variant(
    db: AsyncSession, product_id: uuid.UUID, variant_id: uuid.UUID | None
) -> None:
    product = await db.get(Product, product_id)
    if product is None:
        raise AppError("NOT_FOUND", "Product not found.", 404)

    if variant_id is not None:
        variant = await db.get(ProductVariant, variant_id)
        if variant is None or variant.product_id != product.id:
            raise AppError("NOT_FOUND", "Variant not found for this product.", 404)


async def add_item(
    db: AsyncSession, cart: Cart, product_id: uuid.UUID, variant_id: uuid.UUID | None, quantity: int
) -> Cart:
    await _validate_product_and_variant(db, product_id, variant_id)

    existing = next(
        (item for item in cart.items if item.product_id == product_id and item.variant_id == variant_id),
        None,
    )
    if existing is not None:
        existing.quantity += quantity
    else:
        cart.items.append(CartItem(product_id=product_id, variant_id=variant_id, quantity=quantity))

    await db.commit()
    await db.refresh(cart, attribute_names=["items"])
    return cart


async def update_item(db: AsyncSession, cart: Cart, item_id: uuid.UUID, quantity: int) -> Cart:
    item = next((i for i in cart.items if i.id == item_id), None)
    if item is None:
        raise AppError("NOT_FOUND", "Cart item not found.", 404)

    item.quantity = quantity
    await db.commit()
    await db.refresh(cart, attribute_names=["items"])
    return cart


async def remove_item(db: AsyncSession, cart: Cart, item_id: uuid.UUID) -> Cart:
    item = next((i for i in cart.items if i.id == item_id), None)
    if item is None:
        raise AppError("NOT_FOUND", "Cart item not found.", 404)

    cart.items.remove(item)
    await db.commit()
    await db.refresh(cart, attribute_names=["items"])
    return cart


async def merge_guest_cart_into_user(db: AsyncSession, *, session_id: str, user: User) -> Cart:
    user_cart = await get_or_create_cart(db, user_id=user.id, session_id=None)

    guest_stmt = (
        select(Cart)
        .where(Cart.session_id == session_id, Cart.user_id.is_(None))
        .options(selectinload(Cart.items))
    )
    guest_cart = await db.scalar(guest_stmt)
    if guest_cart is None:
        return user_cart

    for guest_item in list(guest_cart.items):
        existing = next(
            (
                item
                for item in user_cart.items
                if item.product_id == guest_item.product_id and item.variant_id == guest_item.variant_id
            ),
            None,
        )
        if existing is not None:
            existing.quantity += guest_item.quantity
        else:
            user_cart.items.append(
                CartItem(
                    product_id=guest_item.product_id,
                    variant_id=guest_item.variant_id,
                    quantity=guest_item.quantity,
                )
            )

    await db.delete(guest_cart)
    await db.commit()
    await db.refresh(user_cart, attribute_names=["items"])
    return user_cart


async def build_cart_out(db: AsyncSession, cart: Cart) -> CartOut:
    item_outs: list[CartItemOut] = []
    subtotal = 0.0

    for item in cart.items:
        product = await db.get(Product, item.product_id)
        variant = await db.get(ProductVariant, item.variant_id) if item.variant_id else None
        unit_price = float(product.price) + (float(variant.price_delta) if variant else 0.0)
        line_total = unit_price * item.quantity
        subtotal += line_total
        item_outs.append(
            CartItemOut(
                id=item.id,
                product_id=item.product_id,
                variant_id=item.variant_id,
                product_name=product.name,
                quantity=item.quantity,
                unit_price=unit_price,
                line_total=line_total,
            )
        )

    return CartOut(id=cart.id, items=item_outs, subtotal=subtotal)
