"""One-off operational script: elevates an existing user account to admin (or
super_admin) role.

There is currently no self-service or API path to grant admin access -- registration
always defaults new accounts to CUSTOMER (see authentication/service.py). This script
is the safe, auditable alternative to a manual database UPDATE: it goes through the
same SQLAlchemy model as the app, requires the account to already exist (it will not
create one), and is idempotent -- running it twice on an already-elevated account is a
no-op.

Does not take a hardcoded email: pass it as an argument or via the PROMOTE_ADMIN_EMAIL
env var.

Run from backend/:
    python -m scripts.promote_admin someone@example.com
    python -m scripts.promote_admin someone@example.com --role super_admin
    PROMOTE_ADMIN_EMAIL=someone@example.com python -m scripts.promote_admin
"""

import argparse
import asyncio
import os

from sqlalchemy import select

from database.session import SessionLocal
from models.user import User, UserRole


async def main(email: str, role: UserRole) -> None:
    async with SessionLocal() as db:
        user = await db.scalar(select(User).where(User.email == email))
        if user is None:
            print(f"no account found for {email} -- create the account first, then re-run this script.")
            return
        if user.role == role:
            print(f"{email} already has role={role.value}, nothing to do.")
            return

        previous_role = user.role
        user.role = role
        await db.commit()
        print(f"updated {email}: role {previous_role.value} -> {role.value}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "email",
        nargs="?",
        default=os.environ.get("PROMOTE_ADMIN_EMAIL"),
        help="Email of the existing account to elevate. Falls back to PROMOTE_ADMIN_EMAIL env var.",
    )
    parser.add_argument(
        "--role",
        choices=[UserRole.ADMIN.value, UserRole.SUPER_ADMIN.value],
        default=UserRole.ADMIN.value,
        help="Role to grant (default: admin).",
    )
    args = parser.parse_args()

    if not args.email:
        parser.error("email is required (pass as an argument or set PROMOTE_ADMIN_EMAIL)")

    asyncio.run(main(args.email, UserRole(args.role)))
