"""
Shared Telemetry and Security Anomaly Tracking.
Bridges microservices with the IDS service to enable real-time anomaly detection.
"""

import os
import logging
import httpx
from typing import List, Optional
from fastapi import Request
from services.shared.limiter import redis_client

logger = logging.getLogger("shared-telemetry")

IDS_SERVICE_URL = os.getenv("IDS_SERVICE_URL", "http://ids-service:8005")


def get_client_ip(request: Request) -> str:
    """
    Retrieves the client's IP address from headers or connection host.
    """
    client_ip = request.headers.get("x-forwarded-for")
    if client_ip:
        return client_ip.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def log_route_sequence(client_ip: str, route_type: int) -> List[int]:
    """
    Pushes route_type (1: Auth, 2: Wallet, 3: Transaction) to a sliding window of size 5 in Redis.
    """
    redis_key = f"seq:{client_ip}"
    try:
        # Push to list, trim to max length 5, and set expire
        async with redis_client.pipeline(transaction=True) as pipe:
            pipe.rpush(redis_key, str(route_type))
            pipe.ltrim(redis_key, -5, -1)
            pipe.expire(redis_key, 60)
            await pipe.execute()
        
        # Retrieve the updated sequence
        seq_strs = await redis_client.lrange(redis_key, 0, -1)
        return [int(x) for x in seq_strs]
    except Exception as e:
        logger.error(f"Failed to log route sequence in Redis: {e}")
        return [route_type]


async def increment_requests_count(client_ip: str) -> int:
    """
    Increments requests count per minute in Redis.
    """
    redis_key = f"ids_freq:{client_ip}"
    try:
        async with redis_client.pipeline(transaction=True) as pipe:
            pipe.incr(redis_key)
            pipe.expire(redis_key, 60)
            results = await pipe.execute()
            return int(results[0])
    except Exception as e:
        logger.error(f"Failed to increment requests frequency in Redis: {e}")
        return 1


async def check_ids_anomaly(
    ip: str,
    correlation_id: str,
    user_id: Optional[str] = None,
    amount: float = 0.0,
    duration_ms: float = 0.0,
    error_count: int = 0,
    route_type: Optional[int] = None
) -> bool:
    """
    Calls ids-service /analyze route with client telemetry.
    Returns True if an anomaly is detected.
    """
    sequence = []
    if route_type is not None:
        sequence = await log_route_sequence(ip, route_type)
        
    freq_per_min = await increment_requests_count(ip)
    
    payload = {
        "ip": ip,
        "correlation_id": correlation_id,
        "user_id": user_id,
        "amount": amount,
        "duration_ms": duration_ms,
        "error_count": error_count,
        "freq_per_min": freq_per_min,
        "sequence": sequence
    }
    
    url = f"{IDS_SERVICE_URL}/analyze"
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            response = await client.post(url, json=payload)
            if response.status_code == 200:
                data = response.json()
                is_anomaly = data.get("is_anomaly", False)
                if is_anomaly:
                    logger.warning(f"IDS Anomaly detected for IP {ip}: {data}")
                return is_anomaly
            else:
                logger.error(f"IDS Service returned non-200 status code: {response.status_code}")
    except Exception as e:
        logger.error(f"Failed to communicate with IDS Service: {e}")
        
    return False
