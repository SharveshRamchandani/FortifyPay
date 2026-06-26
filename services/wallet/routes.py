"""
Wallet Service Routes.
Contains CRUD operations, deposits, withdrawals, and security freeze triggers.
"""

import json
import uuid
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

# Shared utilities
from services.shared.database import get_db_session
from services.shared.limiter import RateLimiter, redis_client
from services.shared.security import verify_access_token

# Local imports
from services.wallet.models import (
    Wallet,
    WalletCreate,
    WalletResponse,
    DepositRequest,
    WithdrawRequest,
    FreezePayload,
    AuditLog
)
from services.transaction.models import Transaction

router = APIRouter(prefix="/wallets", tags=["Wallet"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# --- Decoupled Authentication Dependency ---

def get_authenticated_claims(token: str = Depends(oauth2_scheme)) -> Dict[str, Any]:
    """
    Decoupled token verification dependency. Resolves claims locally without Auth DB query.
    """
    claims = verify_access_token(token)
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not authenticate session. Invalid credentials.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return claims


# --- Distributed Idempotency Helpers ---

async def enforce_idempotency(request: Request) -> Optional[str]:
    """
    Acquires an idempotency lease in Redis to prevent concurrent retries from executing twice.
    """
    idempotency_key = request.headers.get("x-idempotency-key")
    if not idempotency_key:
        return None
        
    redis_key = f"idempotency:{idempotency_key}"
    
    # Check if this idempotency key was already used/processing
    cached_response = await redis_client.get(redis_key)
    if cached_response:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate idempotency key detected."
        )
        
    # Attempt to acquire lease (expires in 24 hours to keep history)
    acquired = await redis_client.set(redis_key, "processing", nx=True, ex=86400)
    if not acquired:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate idempotency key detected."
        )
        
    return idempotency_key


async def finalize_idempotency(key: str, response_data: Dict[str, Any]) -> None:
    """
    Saves the final response in Redis.
    """
    redis_key = f"idempotency:{key}"
    await redis_client.set(redis_key, json.dumps(response_data), ex=86400)


async def clear_idempotency(key: str) -> None:
    """
    Deletes the idempotency key lease from Redis upon failure.
    """
    redis_key = f"idempotency:{key}"
    await redis_client.delete(redis_key)


# --- Route Implementations ---

@router.post(
    "",
    response_model=WalletResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(limit=5, window=60))]
)
async def create_wallet(
    payload: WalletCreate,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Wallet:
    """
    Creates a new currency wallet for the authenticated user.
    """
    user_id = uuid.UUID(claims.get("sub"))
    currency = payload.currency.upper()
    
    query = select(Wallet).where(Wallet.user_id == user_id, Wallet.currency == currency)
    result = await db.execute(query)
    existing = result.scalars().first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You already have an active wallet for currency: {currency}"
        )
        
    new_wallet = Wallet(
        user_id=user_id,
        currency=currency,
        balance=0.0000,
        is_frozen=False
    )
    
    db.add(new_wallet)
    await db.flush()
    
    # Audit log entry for wallet creation
    audit = AuditLog(
        entity_type="wallet",
        entity_id=new_wallet.id,
        action="created",
        old_state=None,
        new_state=json.dumps({"currency": currency, "balance": "0.0000"})
    )
    db.add(audit)
    
    return new_wallet


@router.get(
    "/me",
    response_model=List[WalletResponse],
    dependencies=[Depends(RateLimiter(limit=30, window=60))]
)
async def get_my_wallets(
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> List[Wallet]:
    """
    Retrieves all wallets belonging to the authenticated user.
    """
    user_id = uuid.UUID(claims.get("sub"))
    query = select(Wallet).where(Wallet.user_id == user_id)
    result = await db.execute(query)
    return list(result.scalars().all())


@router.get(
    "/balance",
    dependencies=[Depends(RateLimiter(limit=30, window=60))]
)
async def get_wallet_balance(
    wallet_id: uuid.UUID,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Dict[str, Any]:
    """
    Retrieves the balance of a specific user wallet.
    """
    query = select(Wallet).where(Wallet.id == wallet_id)
    result = await db.execute(query)
    wallet = result.scalars().first()
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet profile not found"
        )
        
    caller_id = uuid.UUID(claims.get("sub"))
    caller_role = claims.get("role")
    
    if wallet.user_id != caller_id and caller_role not in ("admin", "system"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. You do not own this wallet."
        )
        
    return {
        "wallet_id": wallet.id,
        "balance": wallet.balance,
        "currency": wallet.currency,
        "is_frozen": wallet.is_frozen
    }


@router.post(
    "/deposit",
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def deposit_funds(
    request: Request,
    payload: DepositRequest,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Dict[str, Any]:
    """
    Deposits funds into a wallet. Enforces idempotency keys.
    """
    idempotency_key = await enforce_idempotency(request)
    caller_id = uuid.UUID(claims.get("sub"))
    
    try:
        # Acquire row lock for database integrity
        query = select(Wallet).where(Wallet.id == payload.wallet_id).with_for_update()
        result = await db.execute(query)
        wallet = result.scalars().first()
        
        if not wallet:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Wallet profile not found"
            )
            
        if wallet.user_id != caller_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this wallet."
            )
            
        if wallet.is_frozen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Wallet is frozen. Deposits disabled."
            )
        if wallet.currency != payload.currency.upper():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Deposit currency ({payload.currency}) must match wallet currency ({wallet.currency})."
            )

        # Call IDS Service to verify if deposit is anomalous
        from services.shared.telemetry import get_client_ip, check_ids_anomaly
        client_ip = get_client_ip(request)
        correlation_id = request.state.correlation_id if hasattr(request.state, "correlation_id") else str(uuid.uuid4())
        
        is_anomaly = await check_ids_anomaly(
            ip=client_ip,
            correlation_id=correlation_id,
            user_id=str(caller_id),
            amount=float(payload.amount),
            route_type=2
        )
        if is_anomaly:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="TRANSACTION BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
            )

        old_balance = wallet.balance
        wallet.balance += payload.amount
        db.add(wallet)
        
        # Write to immutable transactions ledger
        tx = Transaction(
            source_wallet_id=None,
            destination_wallet_id=wallet.id,
            amount=payload.amount,
            currency=wallet.currency,
            type="deposit",
            status="success",
            description=payload.description
        )
        db.add(tx)
        await db.flush()
        
        # Write to immutable audit_logs table
        audit = AuditLog(
            entity_type="wallet",
            entity_id=wallet.id,
            action="deposit",
            old_state=json.dumps({"balance": str(old_balance)}),
            new_state=json.dumps({"balance": str(wallet.balance)})
        )
        db.add(audit)
        
        response_data = {
            "transaction_id": str(tx.id),
            "wallet_id": str(wallet.id),
            "amount": float(tx.amount),
            "currency": tx.currency,
            "status": tx.status
        }
        
        if idempotency_key:
            await finalize_idempotency(idempotency_key, response_data)
            
        return response_data
        
    except Exception as e:
        if idempotency_key:
            await clear_idempotency(idempotency_key)
        raise e


@router.post(
    "/withdraw",
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def withdraw_funds(
    request: Request,
    payload: WithdrawRequest,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Dict[str, Any]:
    """
    Withdraws funds from a wallet. Enforces idempotency keys.
    """
    idempotency_key = await enforce_idempotency(request)
    caller_id = uuid.UUID(claims.get("sub"))
    
    try:
        # Acquire row lock for database integrity
        query = select(Wallet).where(Wallet.id == payload.wallet_id).with_for_update()
        result = await db.execute(query)
        wallet = result.scalars().first()
        
        if not wallet:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Wallet profile not found"
            )
            
        if wallet.user_id != caller_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this wallet."
            )
            
        if wallet.is_frozen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Wallet is frozen. Withdrawals disabled."
            )
            
        if wallet.currency != payload.currency.upper():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Withdrawal currency ({payload.currency}) must match wallet currency ({wallet.currency})."
            )
            
        # Error handling for insufficient funds
        if wallet.balance < payload.amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient funds in wallet."
            )
            
        # Call IDS Service to verify if withdrawal is anomalous
        from services.shared.telemetry import get_client_ip, check_ids_anomaly
        client_ip = get_client_ip(request)
        correlation_id = request.state.correlation_id if hasattr(request.state, "correlation_id") else str(uuid.uuid4())
        
        is_anomaly = await check_ids_anomaly(
            ip=client_ip,
            correlation_id=correlation_id,
            user_id=str(caller_id),
            amount=float(payload.amount),
            route_type=2
        )
        if is_anomaly:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="TRANSACTION BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
            )

        old_balance = wallet.balance
        wallet.balance -= payload.amount
        db.add(wallet)
        
        # Write to immutable transactions ledger
        tx = Transaction(
            source_wallet_id=wallet.id,
            destination_wallet_id=None,
            amount=payload.amount,
            currency=wallet.currency,
            type="withdrawal",
            status="success",
            description=payload.description
        )
        db.add(tx)
        await db.flush()
        
        # Write to immutable audit_logs table
        audit = AuditLog(
            entity_type="wallet",
            entity_id=wallet.id,
            action="withdrawal",
            old_state=json.dumps({"balance": str(old_balance)}),
            new_state=json.dumps({"balance": str(wallet.balance)})
        )
        db.add(audit)
        
        response_data = {
            "transaction_id": str(tx.id),
            "wallet_id": str(wallet.id),
            "amount": float(tx.amount),
            "currency": tx.currency,
            "status": tx.status
        }
        
        if idempotency_key:
            await finalize_idempotency(idempotency_key, response_data)
            
        return response_data
        
    except Exception as e:
        if idempotency_key:
            await clear_idempotency(idempotency_key)
        raise e


@router.post(
    "/{wallet_id}/freeze",
    response_model=WalletResponse,
    dependencies=[Depends(RateLimiter(limit=30, window=60))]
)
async def freeze_wallet(
    wallet_id: uuid.UUID,
    payload: FreezePayload,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Wallet:
    """
    Freezes a wallet, blocking all transaction outputs.
    """
    caller_role = claims.get("role")
    if caller_role not in ("admin", "system"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden. Administrative permissions required."
        )
        
    query = select(Wallet).where(Wallet.id == wallet_id)
    result = await db.execute(query)
    wallet = result.scalars().first()
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet profile not found"
        )
        
    if wallet.is_frozen:
        return wallet
        
    wallet.is_frozen = True
    db.add(wallet)
    
    # Audit log
    audit = AuditLog(
        entity_type="wallet",
        entity_id=wallet.id,
        action="frozen",
        old_state=json.dumps({"is_frozen": False}),
        new_state=json.dumps({"is_frozen": True})
    )
    db.add(audit)
    
    return wallet


@router.post(
    "/{wallet_id}/unfreeze",
    response_model=WalletResponse
)
async def unfreeze_wallet(
    wallet_id: uuid.UUID,
    payload: FreezePayload,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Wallet:
    """
    Unfreezes a wallet. Restricted to Admins.
    """
    caller_role = claims.get("role")
    if caller_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden. Admin authorization required."
        )
        
    query = select(Wallet).where(Wallet.id == wallet_id)
    result = await db.execute(query)
    wallet = result.scalars().first()
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet profile not found"
        )
        
    if not wallet.is_frozen:
        return wallet
        
    wallet.is_frozen = False
    db.add(wallet)
    
    # Audit log
    audit = AuditLog(
        entity_type="wallet",
        entity_id=wallet.id,
        action="unfrozen",
        old_state=json.dumps({"is_frozen": True}),
        new_state=json.dumps({"is_frozen": False})
    )
    db.add(audit)
    
    return wallet
