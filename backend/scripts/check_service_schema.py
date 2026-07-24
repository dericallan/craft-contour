"""Read-only diagnostic: reports the current Alembic revision and the actual
column definition of services.duration_minutes on whatever DATABASE_URL is set.

Makes no writes. Use this to confirm the real schema state of a database
before trusting migration output or prior assumptions.

Usage (from backend/):
    python -m scripts.check_service_schema
"""
import asyncio

from sqlalchemy import text

from database.session import SessionLocal


async def main() -> None:
    async with SessionLocal() as session:
        db_info = (
            await session.execute(text("SELECT current_database(), inet_server_addr()::text"))
        ).one()
        print(f"connected to database={db_info[0]!r} server_addr={db_info[1]!r}")

        try:
            alembic_version = (
                await session.execute(text("SELECT version_num FROM alembic_version"))
            ).scalar_one_or_none()
        except Exception as exc:  # noqa: BLE001 -- diagnostic script, report and continue
            alembic_version = f"<error reading alembic_version: {exc}>"
        print(f"alembic_version = {alembic_version}")

        column_info = (
            await session.execute(
                text(
                    "SELECT column_name, is_nullable, data_type "
                    "FROM information_schema.columns "
                    "WHERE table_name = 'services' AND column_name = 'duration_minutes'"
                )
            )
        ).one_or_none()
        if column_info is None:
            print("services.duration_minutes column NOT FOUND")
        else:
            print(
                f"services.duration_minutes: is_nullable={column_info[1]} data_type={column_info[2]}"
            )

        row_count = (await session.execute(text("SELECT count(*) FROM services"))).scalar_one()
        print(f"services row count = {row_count}")


if __name__ == "__main__":
    asyncio.run(main())
