"""
Authentication Service Main Entrypoint.
Sets up the FastAPI application, registers middleware for logging and security tracing,
and configures standard lifespans for database bootstrap.
"""

import time
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

# Shared utilities
from services.shared.database import engine, Base
from services.shared.logging import get_structured_logger

# Local imports
from services.auth.routes import router as auth_router

# Initialize structured logger for Fluentd capture
logger = get_structured_logger("auth-service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Handles microservice startup and shutdown lifecycles.
    Bootstraps schema tables on start and closes db connections on stop.
    """
    logger.info("Initializing Auth Service application context...")
    try:
        # Auto-create tables for local testing environment
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Auth Service database tables initialized successfully.")
    except Exception as e:
        logger.critical("Auth Service database bootstrap failed", exc_info=True)
        raise e
        
    yield
    
    # Close Postgres connection pool on application shutdown
    await engine.dispose()
    logger.info("Auth Service database connections cleanly disposed.")


app = FastAPI(
    title="FortifyPay Authentication Service",
    description="Microservice managing API user access, JWT session lifetimes, and MFA configurations.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS security controls (can be refined to specific domains in production deployment files)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def correlation_id_and_structured_logging(request: Request, call_next):
    """
    HTTP middleware attaching standard Correlation IDs to all system transactions.
    Tracks query execution latency and outputs structured JSON logs for Fluentd ingestion.
    """
    # Fetch existing Trace/Correlation ID or generate a new UUID
    correlation_id = request.headers.get("x-correlation-id", str(uuid.uuid4()))
    request.state.correlation_id = correlation_id
    
    start_time = time.time()

    # Log user sequence in Redis
    client_ip = request.headers.get("x-forwarded-for")
    if client_ip:
        client_ip = client_ip.split(",")[0].strip()
    else:
        client_ip = request.client.host if request.client else "unknown"

    route_type = None
    if request.url.path.startswith("/auth"):
        route_type = 1
    elif request.url.path.startswith(("/wallets", "/wallet")):
        route_type = 2
    elif request.url.path.startswith(("/transactions", "/transaction")):
        route_type = 3

    if route_type is not None:
        try:
            from services.shared.telemetry import log_route_sequence
            await log_route_sequence(client_ip, route_type)
        except Exception:
            pass
    
    try:
        response: Response = await call_next(request)
    except Exception as e:
        # Log unhandled handler exceptions before propagation
        duration_ms = (time.time() - start_time) * 1000
        logger.error(
            "HTTP Request execution crashed",
            exc_info=True,
            extra={
                "correlation_id": correlation_id,
                "path": request.url.path,
                "method": request.method,
                "duration_ms": round(duration_ms, 2)
            }
        )
        raise e
        
    duration_ms = (time.time() - start_time) * 1000
    
    # Log all access attempts, skipping standard noise endpoints (health, swagger specs)
    if not request.url.path.startswith(("/docs", "/redoc", "/openapi.json", "/health")):
        # Read proxy headers if set to track client IP
        client_ip = request.headers.get("x-forwarded-for")
        if client_ip:
            client_ip = client_ip.split(",")[0].strip()
        else:
            client_ip = request.client.host if request.client else "unknown"

        logger.info(
            "HTTP Request completed",
            extra={
                "correlation_id": correlation_id,
                "path": request.url.path,
                "method": request.method,
                "status_code": response.status_code,
                "duration_ms": round(duration_ms, 2),
                "client_ip": client_ip
            }
        )
        
    # Send correlation ID back in response headers for trace debugging
    response.headers["x-correlation-id"] = correlation_id
    return response


# Register routes
app.include_router(auth_router)


@app.get("/health")
async def health_check() -> dict:
    """
    Kubernetes readiness/liveness health check probe endpoint.
    """
    return {"status": "healthy", "service": "auth-service"}
