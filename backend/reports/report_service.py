from datetime import date, datetime, time, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.appointment import Appointment, AppointmentStatus
from models.order import Order, OrderStatus
from models.order_item import OrderItem
from models.product import Product
from models.service import Service
from reports.report_schemas import (
    AppointmentReport,
    AppointmentVolumeByService,
    AppointmentVolumeByStatus,
    DashboardMetrics,
    LowStockProduct,
    SalesReport,
    TopProduct,
)

# Orders that represent a completed sale -- excludes pending (not yet paid),
# cancelled, and refunded.
_SOLD_STATUSES = (OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)


def _day_bounds(date_from: date, date_to: date) -> tuple[datetime, datetime]:
    start = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
    end = datetime.combine(date_to, time.max, tzinfo=timezone.utc)
    return start, end


async def sales_report(db: AsyncSession, date_from: date, date_to: date) -> SalesReport:
    start, end = _day_bounds(date_from, date_to)

    totals_stmt = select(func.count(Order.id), func.coalesce(func.sum(Order.total), 0)).where(
        Order.status.in_(_SOLD_STATUSES), Order.created_at >= start, Order.created_at <= end
    )
    order_count, total_revenue = (await db.execute(totals_stmt)).one()

    top_stmt = (
        select(
            Product.id,
            Product.name,
            func.sum(OrderItem.quantity),
            func.sum(OrderItem.quantity * OrderItem.unit_price),
        )
        .join(OrderItem, OrderItem.product_id == Product.id)
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.status.in_(_SOLD_STATUSES), Order.created_at >= start, Order.created_at <= end)
        .group_by(Product.id, Product.name)
        .order_by(func.sum(OrderItem.quantity * OrderItem.unit_price).desc())
        .limit(10)
    )
    top_rows = (await db.execute(top_stmt)).all()

    return SalesReport(
        date_from=date_from,
        date_to=date_to,
        order_count=order_count,
        total_revenue=float(total_revenue),
        top_products=[
            TopProduct(product_id=pid, product_name=name, quantity_sold=int(qty), revenue=float(rev))
            for pid, name, qty, rev in top_rows
        ],
    )


async def appointment_report(db: AsyncSession, date_from: date, date_to: date) -> AppointmentReport:
    start, end = _day_bounds(date_from, date_to)

    status_stmt = (
        select(Appointment.status, func.count(Appointment.id))
        .where(Appointment.slot_start >= start, Appointment.slot_start <= end)
        .group_by(Appointment.status)
    )
    status_rows = (await db.execute(status_stmt)).all()

    service_stmt = (
        select(Service.id, Service.name, func.count(Appointment.id))
        .join(Appointment, Appointment.service_id == Service.id)
        .where(Appointment.slot_start >= start, Appointment.slot_start <= end)
        .group_by(Service.id, Service.name)
        .order_by(func.count(Appointment.id).desc())
    )
    service_rows = (await db.execute(service_stmt)).all()

    return AppointmentReport(
        date_from=date_from,
        date_to=date_to,
        total=sum(count for _, count in status_rows),
        by_status=[
            AppointmentVolumeByStatus(status=appt_status.value, count=count)
            for appt_status, count in status_rows
        ],
        by_service=[
            AppointmentVolumeByService(service_id=sid, service_name=name, count=count)
            for sid, name, count in service_rows
        ],
    )


async def dashboard_metrics(db: AsyncSession) -> DashboardMetrics:
    today = datetime.now(timezone.utc).date()
    start, end = _day_bounds(today, today)

    orders_today = await db.scalar(
        select(func.count(Order.id)).where(Order.created_at >= start, Order.created_at <= end)
    )
    revenue_today = await db.scalar(
        select(func.coalesce(func.sum(Order.total), 0)).where(
            Order.status.in_(_SOLD_STATUSES), Order.created_at >= start, Order.created_at <= end
        )
    )
    pending_appointments = await db.scalar(
        select(func.count(Appointment.id)).where(Appointment.status == AppointmentStatus.BOOKED)
    )
    low_stock_count = await db.scalar(
        select(func.count(Product.id)).where(Product.stock_quantity <= Product.low_stock_threshold)
    )

    return DashboardMetrics(
        orders_today=orders_today or 0,
        revenue_today=float(revenue_today or 0),
        pending_appointments=pending_appointments or 0,
        low_stock_count=low_stock_count or 0,
    )


async def low_stock_products(db: AsyncSession) -> list[LowStockProduct]:
    stmt = (
        select(Product)
        .where(Product.stock_quantity <= Product.low_stock_threshold)
        .order_by(Product.stock_quantity)
    )
    products = (await db.scalars(stmt)).all()
    return [
        LowStockProduct(
            id=p.id,
            name=p.name,
            sku=p.sku,
            stock_quantity=p.stock_quantity,
            low_stock_threshold=p.low_stock_threshold,
        )
        for p in products
    ]
