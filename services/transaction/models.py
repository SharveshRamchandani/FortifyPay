"""
Transaction Data Models.
Defines database schemas and input/output schemas for the Transaction Microservice.
"""

import uuid
from decimal import Decimal
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Column, String, DateTime, Numeric
from sqlalchemy.dialects.postgresql import UUID
from pydantic import BaseModel, Field

# Shared utilities
from services.shared.database import Base


class Transaction(Base):
    """
    SQLAlchemy model representing the 'transactions' table.
    Tracks all cash flow events (transfers, deposits, withdrawals) as an immutable ledger.
    """
    __tablename__ = "transactions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_wallet_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    destination_wallet_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    amount = Column(Numeric(precision=20, scale=4), nullable=False)
    currency = Column(String(3), nullable=False)
    type = Column(String(20), nullable=False, default="transfer")  # transfer, deposit, withdrawal
    status = Column(String(20), nullable=False, default="pending")  # pending, success, failed
    description = Column(String(255), nullable=True)
    created_at = Column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc)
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

class TransferRequest(BaseModel):
    """Schema representing wallet-to-wallet transfer parameters."""
    source_wallet_id: uuid.UUID
    destination_wallet_id: uuid.UUID
    amount: Decimal = Field(..., gt=Decimal("0.0000"), max_digits=20, decimal_places=4)
    currency: str = Field(..., min_length=3, max_length=3)
    description: Optional[str] = Field(None, max_length=255)


class TransactionResponse(BaseModel):
    """Schema representing serialized transaction info."""
    id: uuid.UUID
    source_wallet_id: Optional[uuid.UUID]
    destination_wallet_id: Optional[uuid.UUID]
    amount: Decimal
    currency: str
    type: str
    status: str
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
