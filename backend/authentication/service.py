import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.email import send_password_reset_email
from authentication.security import (
    create_access_token,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from config import settings
from errors import AppError
from models.password_reset_token import PasswordResetToken
from models.refresh_token import RefreshToken
from models.user import User


async def register_user(db: AsyncSession, email: str, password: str, full_name: str) -> User:
    existing = await db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise AppError("EMAIL_TAKEN", "An account with this email already exists.", 409)

    user = User(email=email, password_hash=hash_password(password), full_name=full_name)
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User:
    user = await db.scalar(select(User).where(User.email == email))
    if user is None or user.password_hash is None or not verify_password(password, user.password_hash):
        raise AppError("INVALID_CREDENTIALS", "Incorrect email or password.", 401)
    if not user.is_active:
        raise AppError("ACCOUNT_LOCKED", "This account is locked.", 403)
    return user


async def issue_tokens(db: AsyncSession, user: User) -> tuple[str, str]:
    access_token = create_access_token(str(user.id), user.role.value)
    raw_refresh, refresh_hash = generate_opaque_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=refresh_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
        )
    )
    await db.commit()
    return access_token, raw_refresh


async def _get_valid_refresh_token(db: AsyncSession, raw_refresh_token: str) -> RefreshToken:
    token_hash = hash_opaque_token(raw_refresh_token)
    token = await db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if token is None or token.revoked_at is not None:
        raise AppError("INVALID_TOKEN", "Refresh token is invalid or has been revoked.", 401)
    if token.expires_at < datetime.now(timezone.utc):
        raise AppError("TOKEN_EXPIRED", "Refresh token has expired.", 401)
    return token


async def rotate_refresh_token(db: AsyncSession, raw_refresh_token: str) -> tuple[str, str]:
    token = await _get_valid_refresh_token(db, raw_refresh_token)
    user = await db.get(User, token.user_id)
    if user is None or not user.is_active:
        raise AppError("INVALID_TOKEN", "Refresh token is invalid or has been revoked.", 401)

    token.revoked_at = datetime.now(timezone.utc)
    return await issue_tokens(db, user)


async def revoke_refresh_token(db: AsyncSession, raw_refresh_token: str) -> None:
    token = await _get_valid_refresh_token(db, raw_refresh_token)
    token.revoked_at = datetime.now(timezone.utc)
    await db.commit()


async def request_password_reset(db: AsyncSession, email: str) -> None:
    user = await db.scalar(select(User).where(User.email == email))
    if user is None:
        # Don't reveal whether the email is registered.
        return

    raw_token, token_hash = generate_opaque_token()
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=datetime.now(timezone.utc)
            + timedelta(minutes=settings.password_reset_token_expire_minutes),
        )
    )
    await db.commit()

    reset_link = f"{settings.frontend_url}/reset-password?token={raw_token}"
    send_password_reset_email(user.email, reset_link)


async def _revoke_all_refresh_tokens(db: AsyncSession, user_id: uuid.UUID) -> None:
    active_tokens = await db.scalars(
        select(RefreshToken).where(RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None))
    )
    for refresh_token in active_tokens:
        refresh_token.revoked_at = datetime.now(timezone.utc)


async def reset_password(db: AsyncSession, raw_token: str, new_password: str) -> None:
    token_hash = hash_opaque_token(raw_token)
    token = await db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash))
    if token is None or token.used_at is not None:
        raise AppError("INVALID_TOKEN", "Reset token is invalid or has already been used.", 401)
    if token.expires_at < datetime.now(timezone.utc):
        raise AppError("TOKEN_EXPIRED", "Reset token has expired.", 401)

    user = await db.get(User, token.user_id)
    if user is None:
        raise AppError("INVALID_TOKEN", "Reset token is invalid or has already been used.", 401)

    user.password_hash = hash_password(new_password)
    token.used_at = datetime.now(timezone.utc)

    # A stolen refresh token shouldn't survive a password reset.
    await _revoke_all_refresh_tokens(db, user.id)
    await db.commit()


async def change_password(db: AsyncSession, user: User, current_password: str, new_password: str) -> None:
    if user.password_hash is None or not verify_password(current_password, user.password_hash):
        raise AppError("INVALID_CREDENTIALS", "Current password is incorrect.", 401)

    user.password_hash = hash_password(new_password)

    # Force re-authentication everywhere else, same as a password reset.
    await _revoke_all_refresh_tokens(db, user.id)
    await db.commit()
