import uuid
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from errors import AppError
from models.address import Address
from models.cart import Cart
from models.order import Order, OrderStatus
from models.order_item import OrderItem
from models.product import Product, ProductStatus
from models.product_variant import ProductVariant
from models.user import User
from notifications.order_emails import send_order_confirmation_email, send_shipping_update_email
from orders import coupon_service, payment_service
from orders.address_helper import resolve_shipping_address
from orders.order_schemas import AddressOut, CheckoutRequest, OrderItemOut, OrderOut


async def to_order_out(db: AsyncSession, order: Order) -> OrderOut:
    address = await db.get(Address, order.shipping_address_id)
    item_outs = []
    for item in order.items:
        product = await db.get(Product, item.product_id)
        item_outs.append(
            OrderItemOut(
                id=item.id,
                product_id=item.product_id,
                variant_id=item.variant_id,
                product_name=product.name if product else "Unknown product",
                quantity=item.quantity,
                unit_price=float(item.unit_price),
            )
        )

    return OrderOut(
        id=order.id,
        user_id=order.user_id,
        status=order.status,
        subtotal=float(order.subtotal),
        discount_total=float(order.discount_total),
        shipping_total=float(order.shipping_total),
        total=float(order.total),
        tracking_number=order.tracking_number,
        shipping_address=AddressOut.model_validate(address),
        items=item_outs,
        created_at=order.created_at,
        updated_at=order.updated_at,
    )


async def checkout(
    db: AsyncSession, user_id: uuid.UUID, payload: CheckoutRequest
) -> tuple[Order, str | None]:
    cart_stmt = select(Cart).where(Cart.user_id == user_id).options(selectinload(Cart.items))
    cart = await db.scalar(cart_stmt)
    if cart is None or not cart.items:
        raise AppError("EMPTY_CART", "Your cart is empty.", 400)

    order_items: list[OrderItem] = []
    subtotal = 0.0

    for cart_item in cart.items:
        product = await db.get(Product, cart_item.product_id)
        if product is None:
            raise AppError("NOT_FOUND", "A product in your cart no longer exists.", 404)
        if product.status != ProductStatus.ACTIVE:
            raise AppError("PRODUCT_UNAVAILABLE", f"'{product.name}' is no longer available.", 409)

        variant = await db.get(ProductVariant, cart_item.variant_id) if cart_item.variant_id else None
        available_stock = variant.stock_quantity if variant else product.stock_quantity
        if available_stock < cart_item.quantity:
            raise AppError("OUT_OF_STOCK", f"'{product.name}' does not have enough stock available.", 409)

        unit_price = float(product.price) + (float(variant.price_delta) if variant else 0.0)
        subtotal += unit_price * cart_item.quantity
        order_items.append(
            OrderItem(
                product_id=cart_item.product_id,
                variant_id=cart_item.variant_id,
                quantity=cart_item.quantity,
                unit_price=unit_price,
            )
        )

    discount_total = 0.0
    coupon = None
    if payload.coupon_code:
        coupon, discount_total = await coupon_service.validate_coupon(db, payload.coupon_code, subtotal)

    # No shipping-rate rules are defined anywhere in the SRS/BRs -- defaults to 0
    # rather than inventing a fee schedule.
    shipping_total = 0.0
    total = subtotal - discount_total + shipping_total

    address = await resolve_shipping_address(
        db, user_id, payload.shipping_address_id, payload.shipping_address
    )

    order = Order(
        user_id=user_id,
        status=OrderStatus.PENDING,
        subtotal=subtotal,
        discount_total=discount_total,
        shipping_total=shipping_total,
        total=total,
        coupon_id=coupon.id if coupon else None,
        shipping_address_id=address.id,
    )
    order.items = order_items
    db.add(order)

    if coupon is not None:
        coupon.times_used += 1

    for cart_item in list(cart.items):
        cart.items.remove(cart_item)

    # Flush (not commit) so order.id is assigned before the gateway order/Payment
    # row is created, without ending the transaction early.
    await db.flush()
    razorpay_order_id = await payment_service.create_gateway_order(db, order)

    await db.commit()
    await db.refresh(order, attribute_names=["items"])

    customer = await db.get(User, user_id)
    if customer is not None:
        send_order_confirmation_email(order, customer.email)

    return order, razorpay_order_id


async def list_orders(
    db: AsyncSession, user_id: uuid.UUID, page: int, page_size: int
) -> tuple[list[Order], int]:
    stmt = (
        select(Order)
        .where(Order.user_id == user_id)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    count_stmt = select(func.count()).select_from(Order).where(Order.user_id == user_id)
    total = await db.scalar(count_stmt) or 0
    orders = list((await db.scalars(stmt)).all())
    return orders, total


async def get_order(db: AsyncSession, order_id: uuid.UUID) -> Order:
    stmt = select(Order).where(Order.id == order_id).options(selectinload(Order.items))
    order = await db.scalar(stmt)
    if order is None:
        raise AppError("NOT_FOUND", "Order not found.", 404)
    return order


async def cancel_order(db: AsyncSession, order: Order) -> Order:
    if order.status not in (OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.PROCESSING):
        raise AppError("ORDER_NOT_CANCELLABLE", "This order can no longer be cancelled.", 409)
    order.status = OrderStatus.CANCELLED
    await db.commit()
    # A partial refresh(attribute_names=["items"]) leaves other columns (e.g.
    # updated_at) expired, which then triggers an unsupported lazy-load once
    # the session is no longer in an awaited context -- re-fetch fully instead.
    return await get_order(db, order.id)


async def list_admin_orders(
    db: AsyncSession,
    *,
    status_filter: OrderStatus | None,
    date_from: datetime | None,
    date_to: datetime | None,
    page: int,
    page_size: int,
) -> tuple[list[Order], int]:
    stmt = select(Order).options(selectinload(Order.items))
    count_stmt = select(func.count()).select_from(Order)

    if status_filter is not None:
        stmt = stmt.where(Order.status == status_filter)
        count_stmt = count_stmt.where(Order.status == status_filter)
    if date_from is not None:
        stmt = stmt.where(Order.created_at >= date_from)
        count_stmt = count_stmt.where(Order.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Order.created_at <= date_to)
        count_stmt = count_stmt.where(Order.created_at <= date_to)

    stmt = stmt.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    total = await db.scalar(count_stmt) or 0
    orders = list((await db.scalars(stmt)).all())
    return orders, total


async def update_order_status(
    db: AsyncSession, order_id: uuid.UUID, new_status: OrderStatus, tracking_number: str | None
) -> Order:
    order = await get_order(db, order_id)
    order.status = new_status
    if tracking_number is not None:
        order.tracking_number = tracking_number
    await db.commit()
    order = await get_order(db, order.id)

    if new_status == OrderStatus.SHIPPED:
        customer = await db.get(User, order.user_id)
        if customer is not None:
            send_shipping_update_email(order, customer.email)

    return order
