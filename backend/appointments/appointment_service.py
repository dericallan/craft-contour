import uuid
from datetime import date as date_type
from datetime import datetime, time, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from appointments.service_service import get_service
from errors import AppError
from models.appointment import Appointment, AppointmentStatus

BUSINESS_HOURS_START = time(9, 0)
BUSINESS_HOURS_END = time(18, 0)


def _eager_load(stmt):
    return stmt.options(selectinload(Appointment.service))


async def list_available_slots(db: AsyncSession, service_id: uuid.UUID, day: date_type) -> list[datetime]:
    service = await get_service(db, service_id)
    if service.duration_minutes is None:
        return []
    duration = timedelta(minutes=service.duration_minutes)

    day_start = datetime.combine(day, BUSINESS_HOURS_START, tzinfo=timezone.utc)
    day_end = datetime.combine(day, BUSINESS_HOURS_END, tzinfo=timezone.utc)

    booked_stmt = select(Appointment.slot_start, Appointment.slot_end).where(
        Appointment.service_id == service_id,
        Appointment.status == AppointmentStatus.BOOKED,
        Appointment.slot_start < day_end,
        Appointment.slot_end > day_start,
    )
    booked = (await db.execute(booked_stmt)).all()

    slots: list[datetime] = []
    cursor = day_start
    while cursor + duration <= day_end:
        candidate_end = cursor + duration
        if not any(cursor < b_end and candidate_end > b_start for b_start, b_end in booked):
            slots.append(cursor)
        cursor += duration
    return slots


async def book_appointment(
    db: AsyncSession, user_id: uuid.UUID, service_id: uuid.UUID, slot_start: datetime
) -> Appointment:
    service = await get_service(db, service_id)
    if not service.is_active:
        raise AppError("SERVICE_INACTIVE", "This service is not currently bookable.", 409)
    if service.duration_minutes is None:
        raise AppError(
            "SERVICE_DURATION_NOT_SET",
            "This service isn't available for online booking yet. Please contact us directly.",
            409,
        )

    slot_end = slot_start + timedelta(minutes=service.duration_minutes)

    overlap_stmt = select(Appointment).where(
        Appointment.service_id == service_id,
        Appointment.status == AppointmentStatus.BOOKED,
        Appointment.slot_start < slot_end,
        Appointment.slot_end > slot_start,
    )
    if await db.scalar(overlap_stmt) is not None:
        raise AppError("SLOT_UNAVAILABLE", "This time slot is no longer available.", 409)

    appointment = Appointment(user_id=user_id, service_id=service_id, slot_start=slot_start, slot_end=slot_end)
    db.add(appointment)
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise AppError("SLOT_UNAVAILABLE", "This time slot is no longer available.", 409) from exc

    await db.refresh(appointment, attribute_names=["service"])
    return appointment


async def list_my_appointments(db: AsyncSession, user_id: uuid.UUID) -> list[Appointment]:
    stmt = _eager_load(
        select(Appointment).where(Appointment.user_id == user_id).order_by(Appointment.slot_start.desc())
    )
    return list((await db.scalars(stmt)).all())


async def get_appointment(db: AsyncSession, appointment_id: uuid.UUID) -> Appointment:
    stmt = _eager_load(select(Appointment).where(Appointment.id == appointment_id))
    appointment = await db.scalar(stmt)
    if appointment is None:
        raise AppError("NOT_FOUND", "Appointment not found.", 404)
    return appointment


async def cancel_appointment(db: AsyncSession, user_id: uuid.UUID, appointment_id: uuid.UUID) -> Appointment:
    appointment = await get_appointment(db, appointment_id)
    if appointment.user_id != user_id:
        raise AppError("FORBIDDEN", "You do not have permission to cancel this appointment.", 403)
    if appointment.status != AppointmentStatus.BOOKED:
        raise AppError("INVALID_STATE", "Only booked appointments can be cancelled.", 409)

    appointment.status = AppointmentStatus.CANCELLED
    await db.commit()
    await db.refresh(appointment, attribute_names=["service"])
    return appointment


async def list_calendar(db: AsyncSession, *, date_from: datetime, date_to: datetime) -> list[Appointment]:
    stmt = _eager_load(
        select(Appointment)
        .where(Appointment.slot_start >= date_from, Appointment.slot_start < date_to)
        .order_by(Appointment.slot_start)
    )
    return list((await db.scalars(stmt)).all())
