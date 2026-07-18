import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from appointments.service_schemas import ServiceCreate, ServiceUpdate
from errors import AppError
from models.service import Service


async def list_services(db: AsyncSession, *, active_only: bool) -> list[Service]:
    stmt = select(Service)
    if active_only:
        stmt = stmt.where(Service.is_active.is_(True))
    stmt = stmt.order_by(Service.name)
    return list((await db.scalars(stmt)).all())


async def get_service(db: AsyncSession, service_id: uuid.UUID) -> Service:
    service = await db.get(Service, service_id)
    if service is None:
        raise AppError("NOT_FOUND", "Service not found.", 404)
    return service


async def create_service(db: AsyncSession, payload: ServiceCreate) -> Service:
    service = Service(**payload.model_dump())
    db.add(service)
    await db.commit()
    await db.refresh(service)
    return service


async def update_service(db: AsyncSession, service_id: uuid.UUID, payload: ServiceUpdate) -> Service:
    service = await get_service(db, service_id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(service, field, value)
    await db.commit()
    await db.refresh(service)
    return service
