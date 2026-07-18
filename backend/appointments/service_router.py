import uuid
from datetime import date as date_type

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from appointments import appointment_service, service_service
from appointments.service_schemas import ServiceCreate, ServiceOut, ServiceUpdate, SlotsOut
from authentication.dependencies import require_role
from database.session import get_db
from models.user import UserRole

router = APIRouter(tags=["services"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.get("/services", response_model=list[ServiceOut])
async def list_services(db: AsyncSession = Depends(get_db)) -> list[ServiceOut]:
    services = await service_service.list_services(db, active_only=True)
    return [ServiceOut.model_validate(s) for s in services]


@router.get("/services/{service_id}/slots", response_model=SlotsOut)
async def get_available_slots(
    service_id: uuid.UUID,
    date: date_type = Query(...),
    db: AsyncSession = Depends(get_db),
) -> SlotsOut:
    service = await service_service.get_service(db, service_id)
    slots = await appointment_service.list_available_slots(db, service_id, date)
    return SlotsOut(date=date, duration_minutes=service.duration_minutes, slots=slots)


@router.get("/admin/services", response_model=list[ServiceOut])
async def admin_list_services(
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> list[ServiceOut]:
    services = await service_service.list_services(db, active_only=False)
    return [ServiceOut.model_validate(s) for s in services]


@router.post("/admin/services", response_model=ServiceOut, status_code=status.HTTP_201_CREATED)
async def create_service(
    body: ServiceCreate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> ServiceOut:
    service = await service_service.create_service(db, body)
    return ServiceOut.model_validate(service)


@router.patch("/admin/services/{service_id}", response_model=ServiceOut)
async def update_service(
    service_id: uuid.UUID,
    body: ServiceUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> ServiceOut:
    service = await service_service.update_service(db, service_id, body)
    return ServiceOut.model_validate(service)
