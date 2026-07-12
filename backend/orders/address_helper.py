import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from errors import AppError
from models.address import Address
from orders.order_schemas import ShippingAddressIn


async def resolve_shipping_address(
    db: AsyncSession,
    user_id: uuid.UUID,
    address_id: uuid.UUID | None,
    address_in: ShippingAddressIn | None,
) -> Address:
    if address_id is not None:
        address = await db.get(Address, address_id)
        if address is None or address.user_id != user_id:
            raise AppError("NOT_FOUND", "Shipping address not found.", 404)
        return address

    if address_in is None:
        raise AppError(
            "SHIPPING_ADDRESS_REQUIRED", "A shipping address or shipping_address_id is required.", 400
        )

    address = Address(user_id=user_id, **address_in.model_dump())
    db.add(address)
    await db.flush()
    return address
