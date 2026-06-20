"""
Authentication Data Models.
Defines SQLAlchemy relational database entities and Pydantic validation schemas.
"""

import uuid
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.dialects.postgresql import UUID
from pydantic import BaseModel, EmailStr, Field

# Local imports
from services.shared.database import Base


class User(Base):
    """
    SQLAlchemy model representing the 'users' table.
    Stores login credentials, security state, and RBAC roles.
    """
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="user")
    is_active = Column(Boolean, nullable=False, default=True)
    is_mfa_enabled = Column(Boolean, nullable=False, default=False)
    mfa_secret = Column(String(255), nullable=True)
    created_at = Column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc)
    )
    updated_at = Column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )


# --- Pydantic Validation Schemas (Pydantic v2) ---

class UserRegister(BaseModel):
    """Schema representing credentials sent on user registration."""
    email: EmailStr
    password: str = Field(..., min_length=12, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=255)


class UserLogin(BaseModel):
    """Schema representing credentials sent on user login."""
    email: EmailStr
    password: str
    mfa_code: Optional[str] = Field(None, min_length=6, max_length=6)


class UserResponse(BaseModel):
    """Schema representing serialized public user profiles."""
    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    is_mfa_enabled: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    """Schema representing token payloads returned to client upon authentication."""
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"


class TokenRefresh(BaseModel):
    """Schema representing payload for JWT rotation."""
    refresh_token: str


class MFAVerify(BaseModel):
    """Schema for validating MFA activation setup."""
    code: str = Field(..., min_length=6, max_length=6)
