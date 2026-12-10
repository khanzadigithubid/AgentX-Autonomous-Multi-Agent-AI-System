"""Pydantic schemas for authentication endpoints."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=200)

    @field_validator("username", mode="before")
    @classmethod
    def clean_username(cls, v: str) -> str:
        # Replace spaces and common separators with underscores
        v = str(v).strip()
        v = v.replace(" ", "_").replace(".", "_").replace("-", "_")
        # Keep only allowed characters
        v = re.sub(r"[^a-zA-Z0-9_]", "", v)
        # Collapse multiple underscores
        v = re.sub(r"_+", "_", v).strip("_")
        if len(v) < 3:
            raise ValueError(
                "Username must be at least 3 characters long. "
                "Only letters, numbers, underscores and hyphens are allowed — no spaces."
            )
        if len(v) > 50:
            raise ValueError("Username must be 50 characters or fewer.")
        return v

    @field_validator("password")
    @classmethod
    def strong_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter.")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit.")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    full_name: Optional[str]
    role: str
    is_active: bool
    avatar_url: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class RefreshRequest(BaseModel):
    refresh_token: str
