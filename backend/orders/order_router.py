import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user, require_role
from config import settings
from database.session import get_db
from errors import AppError
from models.order import OrderStatus
from models.user import User, UserRole
from orders import order_service
from orders.order_schemas import (
    AdminOrderStatusUpdate,
    CheckoutRequest,
    CheckoutResponse,
    OrderOut,
    PaginatedOrders,
)

router = APIRouter(tags=["orders"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.post("/orders/checkout", response_model=CheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout(
    body: CheckoutRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CheckoutResponse:
    order, razorpay_order_id = await order_service.checkout(db, current_user.id, body)
    order_out = await order_service.to_order_out(db, order)
    return CheckoutResponse(
        **order_out.model_dump(),
        razorpay_order_id=razorpay_order_id,
        razorpay_key_id=settings.razorpay_key_id or None,
    )


@router.get("/orders", response_model=PaginatedOrders)
async def list_my_orders(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PaginatedOrders:
    orders, total = await order_service.list_orders(db, current_user.id, page, page_size)
    return PaginatedOrders(
        items=[await order_service.to_order_out(db, o) for o in orders],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.get("/orders/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OrderOut:
    order = await order_service.get_order(db, order_id)
    if order.user_id != current_user.id and current_user.role not in (UserRole.ADMIN, UserRole.SUPER_ADMIN):
        raise AppError("FORBIDDEN", "You do not have permission to view this order.", 403)
    return await order_service.to_order_out(db, order)


@router.post("/orders/{order_id}/cancel", response_model=OrderOut)
async def cancel_order(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OrderOut:
    order = await order_service.get_order(db, order_id)
    if order.user_id != current_user.id:
        raise AppError("FORBIDDEN", "You do not have permission to cancel this order.", 403)
    order = await order_service.cancel_order(db, order)
    return await order_service.to_order_out(db, order)


@router.get("/admin/orders", response_model=PaginatedOrders)
async def list_admin_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> PaginatedOrders:
    orders, total = await order_service.list_admin_orders(
        db,
        status_filter=status_filter,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )
    return PaginatedOrders(
        items=[await order_service.to_order_out(db, o) for o in orders],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.patch("/admin/orders/{order_id}/status", response_model=OrderOut)
async def update_order_status(
    order_id: uuid.UUID,
    body: AdminOrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(_require_admin),
) -> OrderOut:
    order = await order_service.update_order_status(db, order_id, body.status, body.tracking_number)
    return await order_service.to_order_out(db, order)
