import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import require_role
from database.session import get_db
from errors import AppError
from models.user import UserRole
from reports import report_service
from reports.report_schemas import AppointmentReport, DashboardMetrics, LowStockProduct, SalesReport

router = APIRouter(tags=["reports"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.get("/admin/dashboard", response_model=DashboardMetrics)
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> DashboardMetrics:
    return await report_service.dashboard_metrics(db)


@router.get("/admin/inventory/low-stock", response_model=list[LowStockProduct])
async def get_low_stock(
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> list[LowStockProduct]:
    return await report_service.low_stock_products(db)


@router.get("/admin/reports/sales", response_model=SalesReport)
async def get_sales_report(
    date_from: date = Query(..., alias="from"),
    date_to: date = Query(..., alias="to"),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> SalesReport:
    return await report_service.sales_report(db, date_from, date_to)


@router.get("/admin/reports/appointments", response_model=AppointmentReport)
async def get_appointment_report(
    date_from: date = Query(..., alias="from"),
    date_to: date = Query(..., alias="to"),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> AppointmentReport:
    return await report_service.appointment_report(db, date_from, date_to)


@router.get("/admin/reports/export")
async def export_report(
    report_type: str = Query(..., alias="type"),
    date_from: date = Query(..., alias="from"),
    date_to: date = Query(..., alias="to"),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> StreamingResponse:
    if report_type == "sales":
        report = await report_service.sales_report(db, date_from, date_to)
        rows = [["Product", "Quantity Sold", "Revenue"]]
        rows += [[p.product_name, p.quantity_sold, p.revenue] for p in report.top_products]
        filename = f"sales-report-{date_from}-to-{date_to}.csv"
    elif report_type == "appointments":
        report = await report_service.appointment_report(db, date_from, date_to)
        rows = [["Service", "Count"]]
        rows += [[s.service_name, s.count] for s in report.by_service]
        filename = f"appointments-report-{date_from}-to-{date_to}.csv"
    else:
        raise AppError("VALIDATION_ERROR", "type must be 'sales' or 'appointments'.", 400)

    buffer = io.StringIO()
    csv.writer(buffer).writerows(rows)

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
