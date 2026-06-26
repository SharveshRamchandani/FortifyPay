"""
Transaction Microservice Routes.
Handles funds routing, deposits, transfers, and histories.
Implements distributed Redis-based idempotency and asynchronous Celery queues.
"""

import json
import uuid
from typing import Dict, Any, Optional, List
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, func

# Shared utilities
from services.shared.database import get_db_session
from services.shared.limiter import RateLimiter, redis_client
from services.shared.security import verify_access_token

# Model imports
from services.wallet.models import Wallet
from services.transaction.models import Transaction, TransferRequest, TransactionResponse, AuditLog

# Celery tasks
from services.transaction.tasks import process_transfer

router = APIRouter(prefix="/transactions", tags=["Transactions"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# --- Decoupled Authentication Dependency ---

def get_authenticated_claims(token: str = Depends(oauth2_scheme)) -> Dict[str, Any]:
    """
    Decoupled token verification dependency. Resolves claims locally without Auth DB queries.
    """
    claims = verify_access_token(token)
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired or token is invalid.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return claims


# --- Distributed Idempotency Helpers ---

async def enforce_idempotency(request: Request) -> Optional[str]:
    """
    Acquires an idempotency lease in Redis to prevent duplicate submissions.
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
    "/transfer",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def transfer_funds(
    request: Request,
    payload: TransferRequest,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Transaction:
    """
    Initiates a wallet-to-wallet transfer.
    Runs initial validation checks, records transaction as 'pending',
    then offloads execution to an asynchronous Celery task worker.
    """
    idempotency_key = await enforce_idempotency(request)
    caller_id = uuid.UUID(claims.get("sub"))
    
    w1, w2 = payload.source_wallet_id, payload.destination_wallet_id
    if w1 == w2:
        if idempotency_key:
            await clear_idempotency(idempotency_key)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source and destination wallets must be distinct."
        )
        
    try:
        # Load wallets (non-locking select is fine for preliminary routing check)
        q_src = select(Wallet).where(Wallet.id == w1)
        res_src = await db.execute(q_src)
        source_wallet = res_src.scalars().first()
        
        q_dest = select(Wallet).where(Wallet.id == w2)
        res_dest = await db.execute(q_dest)
        dest_wallet = res_dest.scalars().first()
        
        if not source_wallet:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Source wallet profile not found"
            )
        if not dest_wallet:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Destination wallet profile not found"
            )
            
        # Check ownership
        if source_wallet.user_id != caller_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own the source wallet."
            )
            
        # Check freeze
        if source_wallet.is_frozen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Source wallet is frozen. Outbound transfers disabled."
            )
        if dest_wallet.is_frozen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Destination wallet is frozen. Inbound transfers disabled."
            )
            
        # Currency check
        if source_wallet.currency != payload.currency.upper() or dest_wallet.currency != payload.currency.upper():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Currencies must match transaction currency ({payload.currency})."
            )
            
        # Insufficient funds check
        if source_wallet.balance < payload.amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient funds in source wallet."
            )
        # Call IDS Service to verify if transfer is anomalous
        from services.shared.telemetry import get_client_ip, check_ids_anomaly
        client_ip = get_client_ip(request)
        correlation_id = request.state.correlation_id if hasattr(request.state, "correlation_id") else str(uuid.uuid4())
        
        is_anomaly = await check_ids_anomaly(
            ip=client_ip,
            correlation_id=correlation_id,
            user_id=str(caller_id),
            amount=float(payload.amount),
            route_type=3
        )
        if is_anomaly:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="TRANSACTION BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
            )

        # Save pending transaction in database
        tx = Transaction(
            source_wallet_id=w1,
            destination_wallet_id=w2,
            amount=payload.amount,
            currency=payload.currency.upper(),
            type="transfer",
            status="pending",
            description=payload.description
        )
        db.add(tx)
        await db.flush()
        
        # Save audit log for pending transition
        audit = AuditLog(
            entity_type="transaction",
            entity_id=tx.id,
            action="created",
            old_state=None,
            new_state=json.dumps({"status": "pending"})
        )
        db.add(audit)
        
        # We MUST commit the transaction record so the Celery worker thread can read it.
        # (Database transactions in FastAPI dependency generator are auto-committed on success).
        
        # Dispatch task to background Celery worker queue
        process_transfer.delay(str(tx.id))
        
        # Setup idempotency payload response
        response_data = {
            "id": str(tx.id),
            "source_wallet_id": str(tx.source_wallet_id),
            "destination_wallet_id": str(tx.destination_wallet_id),
            "amount": float(tx.amount),
            "currency": tx.currency,
            "type": tx.type,
            "status": tx.status,
            "description": tx.description,
            "created_at": tx.created_at.isoformat()
        }
        
        if idempotency_key:
            await finalize_idempotency(idempotency_key, response_data)
            
        return tx
        
    except Exception as e:
        if idempotency_key:
            await clear_idempotency(idempotency_key)
        raise e


@router.get(
    "/history",
    dependencies=[Depends(RateLimiter(limit=20, window=60))]
)
async def get_transaction_history(
    limit: int = 20,
    offset: int = 0,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    db: AsyncSession = Depends(get_db_session)
) -> Dict[str, Any]:
    """
    Retrieves the paginated list of all transactions involving the current user's wallets.
    """
    caller_id = uuid.UUID(claims.get("sub"))
    
    # 1. Fetch all wallet IDs belonging to this user
    wallets_query = select(Wallet.id).where(Wallet.user_id == caller_id)
    res_wallets = await db.execute(wallets_query)
    wallet_ids = [w[0] for w in res_wallets.all()]
    
    if not wallet_ids:
        return {
            "total": 0,
            "limit": limit,
            "offset": offset,
            "transactions": []
        }
        
    # 2. Query transactions involving these wallets
    tx_query = select(Transaction).where(
        or_(
            Transaction.source_wallet_id.in_(wallet_ids),
            Transaction.destination_wallet_id.in_(wallet_ids)
        )
    ).order_by(Transaction.created_at.desc()).limit(limit).offset(offset)
    
    res_tx = await db.execute(tx_query)
    transactions = res_tx.scalars().all()
    
    # 3. Get total count
    count_query = select(func.count()).select_from(Transaction).where(
        or_(
            Transaction.source_wallet_id.in_(wallet_ids),
            Transaction.destination_wallet_id.in_(wallet_ids)
        )
    )
    res_count = await db.execute(count_query)
    total_count = res_count.scalar() or 0
    
    return {
        "total": total_count,
        "limit": limit,
        "offset": offset,
        "transactions": [
            {
                "id": t.id,
                "source_wallet_id": t.source_wallet_id,
                "destination_wallet_id": t.destination_wallet_id,
                "amount": t.amount,
                "currency": t.currency,
                "type": t.type,
                "status": t.status,
                "description": t.description,
                "created_at": t.created_at
            } for t in transactions
        ]
    }
