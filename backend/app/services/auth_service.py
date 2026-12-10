"""
Authentication service — registration, login, token management.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token
from app.db.models.user import User, UserRole
from app.core.logging import get_logger

logger = get_logger(__name__)


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def register(
        self,
        email: str,
        username: str,
        password: str,
        full_name: str | None = None,
        role: UserRole = UserRole.DEVELOPER,
    ) -> User:
        # Check email uniqueness
        email_exists = await self.db.execute(select(User).where(User.email == email))
        if email_exists.scalar_one_or_none():
            raise ValueError("An account with this email address already exists. Please sign in instead.")

        # Check username uniqueness
        username_exists = await self.db.execute(select(User).where(User.username == username))
        if username_exists.scalar_one_or_none():
            raise ValueError(
                f'The username "{username}" is already taken. '
                "Please choose a different username (e.g. add a number or use a variation)."
            )

        user = User(
            email=email,
            username=username,
            full_name=full_name,
            hashed_password=hash_password(password),
            role=role,
            is_active=True,
        )
        self.db.add(user)
        await self.db.flush()
        await self.db.refresh(user)
        logger.info("user_registered", user_id=str(user.id), email=email)
        return user

    async def authenticate(self, email: str, password: str) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user:
            # Don't reveal whether the email exists (security best practice)
            return None
        if not verify_password(password, user.hashed_password):
            return None
        if not user.is_active:
            return None
        return user

    async def get_tokens(self, user: User) -> dict:
        role_val = user.role.value if hasattr(user.role, "value") else user.role
        return {
            "access_token": create_access_token(str(user.id), {"role": role_val}),
            "refresh_token": create_refresh_token(str(user.id)),
            "token_type": "bearer",
        }

    async def get_user_by_id(self, user_id: str) -> Optional[User]:
        result = await self.db.execute(
            select(User).where(User.id == str(user_id))
        )
        return result.scalar_one_or_none()

    async def update_user(self, user: User, **fields) -> User:
        for key, val in fields.items():
            if hasattr(user, key) and val is not None:
                setattr(user, key, val)
        user.updated_at = datetime.now(timezone.utc)
        await self.db.flush()
        await self.db.refresh(user)
        return user
