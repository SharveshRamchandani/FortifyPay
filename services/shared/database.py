"""
Database Connection and Session Management Module.
Utilizes async SQLAlchemy with configurations designed for high-throughput Postgres.
"""

import os
import uuid
from datetime import datetime, timezone
from typing import AsyncGenerator
from sqlalchemy import Column, String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base

# Resolve database connection URL.
# Uses POSTGRES_ credentials from environmental schema if DATABASE_URL is not directly set.
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    db_user = os.getenv("POSTGRES_USER", "fortifypay_admin")
    db_pass = os.getenv("POSTGRES_PASSWORD", "secure_postgres_db_password_change_me")
    db_host = os.getenv("POSTGRES_HOST", "localhost")
    db_port = os.getenv("POSTGRES_PORT", "5432")
    db_name = os.getenv("POSTGRES_DB", "fortifypay_db")
    DATABASE_URL = f"postgresql+asyncpg://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}"

# Setup production-grade async engine parameters
# pool_size: number of persistent connections in connection pool
# max_overflow: transient connection ceiling above pool_size
# pool_recycle: maximum connection lifespan to recycle stale connections
# pool_pre_ping: validates connections via PING before returning to request flow
engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    pool_size=20,
    max_overflow=10,
    pool_timeout=30,
    pool_recycle=1800,
    pool_pre_ping=True
)

async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)

Base = declarative_base()


class AuditLog(Base):
    """
    SQLAlchemy model representing the 'audit_logs' table.
    Immutable record tracking all ledger state changes for auditing.
    """
    __tablename__ = "audit_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    entity_type = Column(String(50), nullable=False)  # 'wallet', 'transaction'
    entity_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    action = Column(String(50), nullable=False)  # 'created', 'updated', etc.
    old_state = Column(String(1000), nullable=True)  # JSON representation of old states
    new_state = Column(String(1000), nullable=True)  # JSON representation of new states
    created_at = Column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc)
    )


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """
    Asynchronous FastAPI dependency yielding database sessions.
    Automatically handles rollback on failure and release on completion.
    
    Yields:
        An active SQLAlchemy AsyncSession instance.
    """
    async with async_session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
