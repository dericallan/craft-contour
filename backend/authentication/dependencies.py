import uuid

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWTError
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.security import decode_access_token
from database.session import get_db
from errors import AppError
from models.user import User, UserRole

_bearer_scheme = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except (PyJWTError, ValueError, KeyError) as exc:
        raise AppError("INVALID_TOKEN", "Access token is invalid or has expired.", 401) from exc

    user = await db.get(User, user_id)
    if user is None or not user.is_active:
        raise AppError("INVALID_TOKEN", "Access token is invalid or has expired.", 401)
    return user


def require_role(*roles: UserRole):
    async def _check(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in roles:
            raise AppError("FORBIDDEN", "You do not have permission to perform this action.", 403)
        return current_user

    return _check
