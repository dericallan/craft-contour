"""One-off seed: creates the real makeup services provided by the business owner.

Duration is intentionally left unset (None) for every service -- the business owner has
not decided on service durations yet. Do not add default duration values here.

Safe to re-run -- skips any service that already exists by name. Uses the existing
service layer (appointments/service_service.py), not raw SQL, so it goes through the
same validation as the real admin API.

Run from backend/: python -m scripts.seed_sample_services
"""

import asyncio

from sqlalchemy import select

from appointments import service_service
from appointments.service_schemas import ServiceCreate
from database.session import SessionLocal
from models.service import Service

SERVICES = [
    {
        "name": "Bridal Makeup",
        "price": 15000.00,
        "description": (
            "Professional bridal makeup with a customized look designed to enhance your "
            "features and create a flawless, long-lasting finish for your special day."
        ),
    },
    {
        "name": "Non-Bridal Makeup",
        "price": 7000.00,
        "description": (
            "Elegant and customized makeup for special occasions, events, photoshoots, "
            "and celebrations."
        ),
    },
    {
        "name": "Glam Makeup",
        "price": 5000.00,
        "description": (
            "A glamorous makeup look with enhanced eyes, flawless base, and a polished "
            "finish for parties and special occasions."
        ),
    },
    {
        "name": "Fashion Makeup",
        "price": 8000.00,
        "description": (
            "Creative and trend-focused makeup designed for fashion shoots, events, "
            "portfolios, and editorial looks."
        ),
    },
    {
        "name": "Reception Makeup",
        "price": 12000.00,
        "description": (
            "Sophisticated and elegant makeup designed to create a stunning reception "
            "look with a flawless, long-lasting finish."
        ),
    },
    {
        "name": "Guest Makeup",
        "price": 4000.00,
        "description": "Beautiful and elegant makeup for wedding guests and special occasions.",
    },
]


async def main() -> None:
    async with SessionLocal() as db:
        for item in SERVICES:
            existing = await db.scalar(select(Service).where(Service.name == item["name"]))
            if existing is not None:
                print(f"service exists, skipping: {item['name']}")
                continue
            await service_service.create_service(
                db,
                ServiceCreate(
                    name=item["name"],
                    description=item["description"],
                    duration_minutes=None,
                    price=item["price"],
                    is_active=True,
                ),
            )
            print(f"created service: {item['name']}")


if __name__ == "__main__":
    asyncio.run(main())
