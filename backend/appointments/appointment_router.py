import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from appointments import appointment_service
from appointments.appointment_schemas import AppointmentCreate, AppointmentOut
from authentication.dependencies import get_current_user, require_role
from database.session import get_db
from models.appointment import Appointment
from models.user import User, UserRole

router = APIRouter(tags=["appointments"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


def _to_out(appointment: Appointment) -> AppointmentOut:
    return AppointmentOut(
        id=appointment.id,
        user_id=appointment.user_id,
        service_id=appointment.service_id,
        service_name=appointment.service.name,
        slot_start=appointment.slot_start,
        slot_end=appointment.slot_end,
        status=appointment.status,
        created_at=appointment.created_at,
    )


@router.post("/appointments", response_model=AppointmentOut, status_code=status.HTTP_201_CREATED)
async def book_appointment(
    body: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AppointmentOut:
    appointment = await appointment_service.book_appointment(
        db, current_user.id, body.service_id, body.slot_start
    )
    return _to_out(appointment)


@router.get("/appointments", response_model=list[AppointmentOut])
async def list_my_appointments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[AppointmentOut]:
    appointments = await appointment_service.list_my_appointments(db, current_user.id)
    return [_to_out(a) for a in appointments]


@router.post("/appointments/{appointment_id}/cancel", response_model=AppointmentOut)
async def cancel_appointment(
    appointment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AppointmentOut:
    appointment = await appointment_service.cancel_appointment(db, current_user.id, appointment_id)
    return _to_out(appointment)


@router.get("/admin/appointments", response_model=list[AppointmentOut])
async def admin_list_appointments(
    date_from: datetime = Query(...),
    date_to: datetime = Query(...),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> list[AppointmentOut]:
    appointments = await appointment_service.list_calendar(db, date_from=date_from, date_to=date_to)
    return [_to_out(a) for a in appointments]
