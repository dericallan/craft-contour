import uuid
from datetime import datetime

from pydantic import BaseModel

from models.appointment import AppointmentStatus


class AppointmentCreate(BaseModel):
    service_id: uuid.UUID
    slot_start: datetime


class AppointmentOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    service_id: uuid.UUID
    service_name: str
    slot_start: datetime
    slot_end: datetime
    status: AppointmentStatus
    created_at: datetime
