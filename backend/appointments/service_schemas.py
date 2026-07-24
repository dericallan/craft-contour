import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class ServiceCreate(BaseModel):
    name: str
    description: str | None = None
    duration_minutes: int | None = None
    price: float
    is_active: bool = True


class ServiceUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    duration_minutes: int | None = None
    price: float | None = None
    is_active: bool | None = None


class ServiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    duration_minutes: int | None
    price: float
    is_active: bool


class SlotsOut(BaseModel):
    date: date
    duration_minutes: int | None
    slots: list[datetime]
