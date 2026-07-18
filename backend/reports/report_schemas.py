import uuid
from datetime import date

from pydantic import BaseModel


class TopProduct(BaseModel):
    product_id: uuid.UUID
    product_name: str
    quantity_sold: int
    revenue: float


class SalesReport(BaseModel):
    date_from: date
    date_to: date
    order_count: int
    total_revenue: float
    top_products: list[TopProduct]


class AppointmentVolumeByStatus(BaseModel):
    status: str
    count: int


class AppointmentVolumeByService(BaseModel):
    service_id: uuid.UUID
    service_name: str
    count: int


class AppointmentReport(BaseModel):
    date_from: date
    date_to: date
    total: int
    by_status: list[AppointmentVolumeByStatus]
    by_service: list[AppointmentVolumeByService]


class DashboardMetrics(BaseModel):
    orders_today: int
    revenue_today: float
    pending_appointments: int
    low_stock_count: int


class LowStockProduct(BaseModel):
    id: uuid.UUID
    name: str
    sku: str
    stock_quantity: int
    low_stock_threshold: int
