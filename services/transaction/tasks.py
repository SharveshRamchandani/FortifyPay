"""
Celery Task Definitions for Transactions.
Orchestrates asynchronous, ACID-compliant transaction transfers with wallet record row-locking.
"""

import os
import uuid
import asyncio
import json
import logging
from celery import Celery
from sqlalchemy.future import select

# Shared components
from services.shared.database import async_session_factory
from services.wallet.models import Wallet
from services.transaction.models import Transaction, AuditLog

# Celery broker configuration
CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/1")
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")

celery_app = Celery(
    "transaction_tasks",
    broker=CELERY_BROKER_URL,
    backend=CELERY_RESULT_BACKEND
)

logger = logging.getLogger("celery_worker")


async def async_process_transfer(transaction_id: str) -> bool:
    """
    Internal asynchronous processor performing ACID balance shifts and locks.
    """
    tx_uuid = uuid.UUID(transaction_id)
    
    async with async_session_factory() as db:
        try:
            # 1. Fetch transaction record
            query = select(Transaction).where(Transaction.id == tx_uuid)
            res = await db.execute(query)
            tx = res.scalars().first()
            
            if not tx:
                logger.error(f"Transaction {transaction_id} not found in database.")
                return False
                
            if tx.status != "pending":
                logger.warning(f"Transaction {transaction_id} already processed with status: {tx.status}")
                return True
                
            # 2. Lock wallets in sorted order to avoid deadlock
            w1, w2 = tx.source_wallet_id, tx.destination_wallet_id
            if not w1 or not w2:
                raise ValueError("Transaction missing source or destination wallet.")
                
            sorted_ids = sorted([w1, w2])
            
            wallets = {}
            for wid in sorted_ids:
                q = select(Wallet).where(Wallet.id == wid).with_for_update()
                r = await db.execute(q)
                w = r.scalars().first()
                if not w:
                    raise ValueError(f"Wallet {wid} not found.")
                wallets[wid] = w
                
            src = wallets[w1]
            dest = wallets[w2]
            
            # Validation checks
            # 1. Check if frozen
            if src.is_frozen or dest.is_frozen:
                raise ValueError("One or both wallets are frozen.")
                
            # 2. Check currencies match transaction currency
            if src.currency != tx.currency or dest.currency != tx.currency:
                raise ValueError("Currency mismatch between wallets and transaction.")
                
            # 3. Check sufficient funds
            if src.balance < tx.amount:
                raise ValueError("Insufficient funds in source wallet.")
                
            # Perform balance transfers
            old_src_balance = src.balance
            old_dest_balance = dest.balance
            
            src.balance -= tx.amount
            dest.balance += tx.amount
            
            # Update transaction status
            old_tx_status = tx.status
            tx.status = "success"
            
            db.add(src)
            db.add(dest)
            db.add(tx)
            
            # Create AuditLog entries
            audit_src = AuditLog(
                entity_type="wallet",
                entity_id=src.id,
                action="transfer_out",
                old_state=json.dumps({"balance": str(old_src_balance)}),
                new_state=json.dumps({"balance": str(src.balance)})
            )
            audit_dest = AuditLog(
                entity_type="wallet",
                entity_id=dest.id,
                action="transfer_in",
                old_state=json.dumps({"balance": str(old_dest_balance)}),
                new_state=json.dumps({"balance": str(dest.balance)})
            )
            audit_tx = AuditLog(
                entity_type="transaction",
                entity_id=tx.id,
                action="status_change",
                old_state=json.dumps({"status": old_tx_status}),
                new_state=json.dumps({"status": "success"})
            )
            db.add(audit_src)
            db.add(audit_dest)
            db.add(audit_tx)
            
            await db.commit()
            logger.info(f"Transaction {transaction_id} executed successfully.")
            return True
            
        except Exception as e:
            # Rollback database state
            await db.rollback()
            logger.error(f"Failed to process transaction {transaction_id}: {str(e)}")
            
            # Re-open session to update transaction to failed state
            async with async_session_factory() as error_db:
                err_tx_query = select(Transaction).where(Transaction.id == tx_uuid)
                err_res = await error_db.execute(err_tx_query)
                err_tx = err_res.scalars().first()
                if err_tx and err_tx.status == "pending":
                    old_status = err_tx.status
                    err_tx.status = "failed"
                    err_tx.description = f"Error: {str(e)}"
                    error_db.add(err_tx)
                    
                    audit_fail = AuditLog(
                        entity_type="transaction",
                        entity_id=err_tx.id,
                        action="status_change",
                        old_state=json.dumps({"status": old_status}),
                        new_state=json.dumps({"status": "failed"})
                    )
                    error_db.add(audit_fail)
                    await error_db.commit()
            return False


@celery_app.task(name="tasks.process_transfer")
def process_transfer(transaction_id_str: str) -> bool:
    """
    Celery task wrapper running the asynchronous ACID transfer workflow.
    """
    loop = asyncio.get_event_loop()
    if loop.is_closed():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    return loop.run_until_complete(async_process_transfer(transaction_id_str))
