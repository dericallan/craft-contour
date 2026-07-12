import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from config import settings
from errors import AppError
from models.order import Order, OrderStatus
from models.payment import Payment, PaymentStatus
from models.product import Product
from models.product_variant import ProductVariant
from orders import razorpay_client


async def create_gateway_order(db: AsyncSession, order: Order) -> str | None:
    """Creates a Razorpay order + Payment row for a just-created pending Order.

    Returns the Razorpay order id, or None if no gateway credentials are configured
    yet (dev default) -- checkout still succeeds, just without a payment widget.
    """
    if not settings.razorpay_key_id or not settings.razorpay_key_secret:
        return None

    gateway_order = await razorpay_client.create_order(float(order.total), receipt=str(order.id))
    payment = Payment(
        order_id=order.id,
        gateway="razorpay",
        gateway_reference=gateway_order["id"],
        status=PaymentStatus.PENDING,
        amount=order.total,
    )
    db.add(payment)
    return gateway_order["id"]


async def get_payment_for_order(db: AsyncSession, order_id: uuid.UUID) -> Payment:
    payment = await db.scalar(select(Payment).where(Payment.order_id == order_id))
    if payment is None:
        raise AppError("NOT_FOUND", "No payment found for this order.", 404)
    return payment


async def _decrement_stock(db: AsyncSession, order: Order) -> None:
    for item in order.items:
        if item.variant_id:
            variant = await db.get(ProductVariant, item.variant_id)
            if variant:
                variant.stock_quantity = max(0, variant.stock_quantity - item.quantity)
        else:
            product = await db.get(Product, item.product_id)
            if product:
                product.stock_quantity = max(0, product.stock_quantity - item.quantity)


async def _restore_stock(db: AsyncSession, order: Order) -> None:
    for item in order.items:
        if item.variant_id:
            variant = await db.get(ProductVariant, item.variant_id)
            if variant:
                variant.stock_quantity += item.quantity
        else:
            product = await db.get(Product, item.product_id)
            if product:
                product.stock_quantity += item.quantity


async def handle_webhook(db: AsyncSession, payload: dict) -> None:
    event = payload.get("event")
    entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
    razorpay_order_id = entity.get("order_id")
    if not razorpay_order_id:
        return

    payment = await db.scalar(select(Payment).where(Payment.gateway_reference == razorpay_order_id))
    if payment is None:
        return

    if event == "payment.captured":
        payment.status = PaymentStatus.SUCCEEDED
        payment.gateway_reference = entity.get("id", payment.gateway_reference)

        order_stmt = select(Order).where(Order.id == payment.order_id).options(selectinload(Order.items))
        order = await db.scalar(order_stmt)
        if order is not None:
            order.status = OrderStatus.PAID
            await _decrement_stock(db, order)
    elif event == "payment.failed":
        payment.status = PaymentStatus.FAILED

    await db.commit()


async def refund_order(db: AsyncSession, order_id: uuid.UUID) -> None:
    order_stmt = select(Order).where(Order.id == order_id).options(selectinload(Order.items))
    order = await db.scalar(order_stmt)
    if order is None:
        raise AppError("NOT_FOUND", "Order not found.", 404)

    payment = await get_payment_for_order(db, order_id)
    if payment.status != PaymentStatus.SUCCEEDED:
        raise AppError("PAYMENT_NOT_REFUNDABLE", "This order has no successful payment to refund.", 409)

    await razorpay_client.refund_payment(payment.gateway_reference, float(payment.amount))

    payment.status = PaymentStatus.REFUNDED
    if order.status not in (OrderStatus.SHIPPED, OrderStatus.DELIVERED):
        await _restore_stock(db, order)
    order.status = OrderStatus.REFUNDED

    await db.commit()
