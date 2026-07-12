import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user, require_role
from database.session import get_db
from errors import AppError
from models.user import User, UserRole
from orders import order_service, payment_service, razorpay_client
from orders.order_schemas import OrderOut
from orders.payment_schemas import PaymentOut

router = APIRouter(tags=["payments"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.post("/payments/webhook")
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    if not razorpay_client.verify_webhook_signature(body, signature):
        raise AppError("INVALID_SIGNATURE", "Webhook signature verification failed.", 400)

    payload = await request.json()
    await payment_service.handle_webhook(db, payload)
    return {"status": "ok"}


@router.get("/orders/{order_id}/payment", response_model=PaymentOut)
async def get_payment_status(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PaymentOut:
    order = await order_service.get_order(db, order_id)
    if order.user_id != current_user.id and current_user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN):
        raise AppError("FORBIDDEN", "You do not have permission to view this order's payment.", 403)
    payment = await payment_service.get_payment_for_order(db, order_id)
    return PaymentOut.model_validate(payment)


@router.post("/orders/{order_id}/refund", response_model=OrderOut)
async def refund_order(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> OrderOut:
    await payment_service.refund_order(db, order_id)
    order = await order_service.get_order(db, order_id)
    return await order_service.to_order_out(db, order)
