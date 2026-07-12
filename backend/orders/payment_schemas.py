import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from models.payment import PaymentStatus


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    order_id: uuid.UUID
    gateway: str
    status: PaymentStatus
    amount: float
    created_at: datetime
    updated_at: datetime
