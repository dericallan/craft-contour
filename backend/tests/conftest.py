import pytest_asyncio
from sqlalchemy import text

from database.session import SessionLocal


@pytest_asyncio.fixture(autouse=True)
async def clean_auth_tables():
    async with SessionLocal() as session:
        await session.execute(text("TRUNCATE TABLE refresh_tokens, password_reset_tokens, users CASCADE"))
        await session.commit()
    yield
