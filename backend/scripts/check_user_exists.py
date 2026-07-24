"""Read-only lookup: does a user with this email exist, and what is their role/status.

Makes no writes. Prints only non-sensitive fields (no password_hash, no tokens).

Usage:
    python -m scripts.check_user_exists someone@example.com
"""
import argparse
import asyncio

from sqlalchemy import select

from database.session import SessionLocal
from models.user import User


async def main(email: str) -> None:
    async with SessionLocal() as session:
        user = await session.scalar(select(User).where(User.email == email))
        if user is None:
            print(f"NOT_FOUND: no user with email {email}")
            return
        print(
            "FOUND: "
            f"role={user.role.value} is_active={user.is_active} "
            f"has_password={user.password_hash is not None} "
            f"oauth_provider={user.oauth_provider.value if user.oauth_provider else None} "
            f"created_at={user.created_at.isoformat()}"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("email")
    args = parser.parse_args()
    asyncio.run(main(args.email))
