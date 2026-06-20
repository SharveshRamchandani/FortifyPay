"""
Wallet Data Models.
Defines database schemas and input/output schemas for the Wallet Microservice.
"""

import uuid
from decimal import Decimal
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Column, String, Boolean, DateTime, Numeric
from sqlalchemy.dialects.postgresql import UUID
from pydantic import BaseModel, Field

# Shared utilities
from services.shared.database import Base


class Wallet(Base):
    """
    SQLAlchemy model representing the 'wallets' table.
    Tracks user balances, currency types, and frozen security states.
    """
    __tablename__ = "wallets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    balance = Column(Numeric(precision=20, scale=4), nullable=False, default=Decimal("0.0000"))
    currency = Column(String(3), nullable=False, default="USD")
    is_frozen = Column(Boolean, nullable=False, default=False)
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


class AuditLog(Base):
    """
    SQLAlchemy model representing the 'audit_logs' table.
    Immutable record tracking all ledger state changes for auditing.
    """
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    entity_type = Column(String(50), nullable=False)  # 'wallet', 'transaction'
    entity_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    action = Column(String(50), nullable=False)  # 'created', 'updated', 'deposit', 'withdrawal', 'transfer_success', etc.
    old_state = Column(String(1000), nullable=True)  # JSON representation of old states
    new_state = Column(String(1000), nullable=True)  # JSON representation of new states
    created_at = Column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc)
    )


# --- Pydantic Validation Models (Pydantic v2) ---

class WalletCreate(BaseModel):
    """Schema representing wallet creation payload."""
    currency: str = Field("USD", min_length=3, max_length=3, description="ISO Currency Code (e.g. USD)")


class WalletResponse(BaseModel):
    """Schema representing serialized wallet info."""
    id: uuid.UUID
    user_id: uuid.UUID
    balance: Decimal
    currency: str
    is_frozen: bool
    created_at: datetime

    class Config:
        from_attributes = True


class DepositRequest(BaseModel):
    """Schema representing deposit details."""
    wallet_id: uuid.UUID
    amount: Decimal = Field(..., gt=Decimal("0.0000"), max_digits=20, decimal_places=4)
    currency: str = Field(..., min_length=3, max_length=3)
    description: Optional[str] = Field(None, max_length=255)


class WithdrawRequest(BaseModel):
    """Schema representing withdrawal details."""
    wallet_id: uuid.UUID
    amount: Decimal = Field(..., gt=Decimal("0.0000"), max_digits=20, decimal_places=4)
    currency: str = Field(..., min_length=3, max_length=3)
    description: Optional[str] = Field(None, max_length=255)


class FreezePayload(BaseModel):
    """Schema representing freeze/unfreeze action commands."""
    reason: str = Field(..., min_length=5, description="Administrative or threat response reason for freeze")
