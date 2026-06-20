"""
Redis-based Distributed Sliding Window Rate Limiter.
Enforces API access thresholds across horizontally scaled microservice pods.
"""

import time
import os
import logging
from fastapi import HTTPException, status, Request
from redis.asyncio import Redis  # type: ignore[import-untyped]

# Fetch Redis configurations from environment.
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", "")
REDIS_DB = int(os.getenv("REDIS_DB", "0"))

# Initialize async Redis client
redis_client = Redis(
    host=REDIS_HOST,
    port=REDIS_PORT,
    password=REDIS_PASSWORD or None,
    db=REDIS_DB,
    decode_responses=True
)

logger = logging.getLogger("shared-limiter")


class RateLimiter:
    """
    Sliding window rate limiter using Redis sorted sets (zsets).
    Prevents brute-forcing while remaining resilient to Redis failovers.
    """

    def __init__(self, limit: int, window: int) -> None:
        """
        Initializes the rate limiter boundaries.
        
        Args:
            limit: Maximum allowed requests within the time window.
            window: Time window size in seconds.
        """
        self.limit = limit
        self.window = window

    async def __call__(self, request: Request) -> None:
        """
        FastAPI dependency handler checking the request volume.
        
        Args:
            request: The incoming FastAPI request instance.
            
        Raises:
            HTTPException: 429 Too Many Requests if client exceeds the rate threshold.
        """
        # Determine client source IP, accounting for downstream headers if fronted by gateway.
        client_ip = request.headers.get("x-forwarded-for")
        if client_ip:
            client_ip = client_ip.split(",")[0].strip()
        else:
            client_ip = request.client.host if request.client else "unknown"

        endpoint = request.url.path
        rate_key = f"ratelimit:{client_ip}:{endpoint}"
        
        now = time.time()
        clear_before = now - self.window
        
        try:
            async with redis_client.pipeline(transaction=True) as pipe:
                # Purge entries older than the sliding window threshold
                pipe.zremrangebyscore(rate_key, 0, clear_before)
                # Add current request with timestamp
                pipe.zadd(rate_key, {str(now): now})
                # Count current items inside window
                pipe.zcard(rate_key)
                # Ensure key expires after window elapsed to save memory
                pipe.expire(rate_key, self.window)
                
                # Execute atomic operations
                results = await pipe.execute()
                current_requests = results[2]  # zcard count output
                
            if current_requests > self.limit:
                logger.warning(
                    "Rate limit triggered",
                    extra={"ip": client_ip, "endpoint": endpoint, "count": current_requests}
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please slow down and try again."
                )
        except HTTPException:
            raise
        except Exception as e:
            # Log Redis connection/runtime failures, but allow request to fail open 
            # to prevent a Redis dependency crash from causing complete API downtime.
            logger.error("Rate limiter Redis failure", exc_info=True)
            pass
