"""
Authentication API Endpoints.
Implements registration, JWT-based login/refresh, logout, and multi-factor authentication (MFA).
"""

import uuid
import pyotp  # type: ignore
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

# Shared utilities
from services.shared.database import get_db_session
from services.shared.limiter import RateLimiter, redis_client
from services.shared.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)

# Local imports
from services.auth.models import (
    User,
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
    TokenRefresh,
    MFAVerify
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# --- Authentication Dependency ---

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db_session)
) -> User:
    """
    FastAPI dependency to retrieve and validate the authenticated user from the JWT token.
    
    Args:
        token: Bearer token provided in authorization headers.
        db: Database session.
        
    Returns:
        The matching User object.
        
    Raises:
        HTTPException: 401 Unauthorized if token is expired or invalid.
    """
    payload = verify_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or signature invalid",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is missing required identifiers",
        )
    
    # Query Postgres database using async dialect
    query = select(User).where(User.id == user_id)
    result = await db.execute(query)
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user profile does not exist",
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is currently disabled",
        )
        
    return user


# --- Route Implementations ---

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(limit=5, window=60))]
)
async def register(
    payload: UserRegister,
    db: AsyncSession = Depends(get_db_session)
) -> User:
    """
    Registers a new user inside the database.
    Rate-limited to prevent automated spam accounts.
    """
    # Check if a user with this email already exists
    query = select(User).where(User.email == payload.email)
    result = await db.execute(query)
    existing_user = result.scalars().first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists"
        )
        
    # Generate password hash using Bcrypt
    hashed = hash_password(payload.password)
    
    # Store user (Default role is 'user')
    new_user = User(
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hashed,
        role="user",
        is_active=True,
        is_mfa_enabled=False
    )
    
    db.add(new_user)
    await db.flush()  # Flush to populate ID but commit is handled by dependency generator
    
    return new_user


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def login(
    request: Request,
    payload: UserLogin,
    db: AsyncSession = Depends(get_db_session)
) -> TokenResponse:
    """
    Authenticates a user via email and password, plus MFA code if enabled.
    Returns access and refresh tokens.
    """
    # Identify client IP and correlation ID
    from services.shared.telemetry import get_client_ip, check_ids_anomaly
    client_ip = get_client_ip(request)
    correlation_id = request.state.correlation_id if hasattr(request.state, "correlation_id") else str(uuid.uuid4())

    query = select(User).where(User.email == payload.email)
    result = await db.execute(query)
    user = result.scalars().first()
    
    # Security Note: Use unified error message to avoid account harvesting/enumeration
    invalid_credentials_exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials or authentication failed"
    )
    
    if not user or not verify_password(user.password_hash, payload.password):  # type: ignore[arg-type]
        is_anomaly = await check_ids_anomaly(
            ip=client_ip,
            correlation_id=correlation_id,
            error_count=1,
            route_type=1
        )
        if is_anomaly:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="ACCESS BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
            )
        raise invalid_credentials_exc
        
    # Enforce MFA validation if MFA is enabled
    if user.is_mfa_enabled:
        if not payload.mfa_code:
            # Raise a specific validation challenge to tell the client MFA is required
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="MFA_REQUIRED"
            )
        
        totp = pyotp.TOTP(user.mfa_secret)  # type: ignore[arg-type]
        if not totp.verify(payload.mfa_code):
            is_anomaly = await check_ids_anomaly(
                ip=client_ip,
                correlation_id=correlation_id,
                error_count=1,
                route_type=1
            )
            if is_anomaly:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="ACCESS BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
                )
            raise invalid_credentials_exc
            
    is_anomaly = await check_ids_anomaly(
        ip=client_ip,
        correlation_id=correlation_id,
        user_id=str(user.id),
        route_type=1
    )
    if is_anomaly:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ACCESS BLOCKED BY AI IDS. IP ISOLATION TRIGGERED."
        )

    # Generate tokens (Access token: 15 min, Refresh token: 7 days stored in Redis)
    access_token = create_access_token({"sub": str(user.id), "role": user.role})
    
    refresh_token = str(uuid.uuid4())
    redis_key = f"refresh_token:{refresh_token}"
    await redis_client.set(redis_key, str(user.id), ex=7 * 24 * 60 * 60)
    
    return TokenResponse(access_token=access_token, refresh_token=refresh_token)


@router.post(
    "/refresh",
    response_model=TokenResponse,
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def refresh_tokens(
    payload: TokenRefresh,
    db: AsyncSession = Depends(get_db_session)
) -> TokenResponse:
    """
    Rotates active token sessions using a valid refresh token from Redis.
    """
    redis_key = f"refresh_token:{payload.refresh_token}"
    user_id = await redis_client.get(redis_key)
    
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired or token is invalid"
        )
        
    query = select(User).where(User.id == user_id)
    result = await db.execute(query)
    user = result.scalars().first()
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with session is no longer active"
        )
        
    # Rotate refresh token to prevent session replay attacks
    await redis_client.delete(redis_key)
    
    new_refresh_token = str(uuid.uuid4())
    new_redis_key = f"refresh_token:{new_refresh_token}"
    await redis_client.set(new_redis_key, str(user.id), ex=7 * 24 * 60 * 60)
    
    # Emit new rotated access token
    access_token = create_access_token({"sub": str(user.id), "role": user.role})
    
    return TokenResponse(access_token=access_token, refresh_token=new_refresh_token)


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(RateLimiter(limit=10, window=60))]
)
async def logout(
    payload: TokenRefresh,
) -> dict:
    """
    Revokes the provided refresh token by removing it from Redis.
    """
    redis_key = f"refresh_token:{payload.refresh_token}"
    await redis_client.delete(redis_key)
    return {"detail": "Session logged out and refresh token revoked successfully"}


@router.post(
    "/mfa/enable",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(RateLimiter(limit=5, window=60))]
)
async def enable_mfa(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
) -> dict:
    """
    Generates a TOTP secret configuration payload for setting up Authenticator.
    Returns the secret key and the provisioning URI.
    """
    if user.is_mfa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA is already configured and active on this account"
        )
        
    # Generate new random Base32 TOTP secret key
    mfa_secret = pyotp.random_base32()
    user.mfa_secret = mfa_secret  # type: ignore[assignment]
    
    # Save the updated user config temporarily
    db.add(user)
    
    # Construct standard provisioning URI for authenticator apps (e.g. Google Authenticator)
    totp = pyotp.TOTP(mfa_secret)
    provisioning_uri = totp.provisioning_uri(name=user.email, issuer_name="FortifyPay")  # type: ignore[arg-type]
    
    return {
        "secret": mfa_secret,
        "provisioning_uri": provisioning_uri
    }


@router.post(
    "/mfa/verify",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(RateLimiter(limit=5, window=60))]
)
async def verify_mfa(
    payload: MFAVerify,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
) -> dict:
    """
    Validates a test code from the user's TOTP setup to activate MFA protection.
    """
    if not user.mfa_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA secret has not been initialized. Request /mfa/enable first."
        )
        
    totp = pyotp.TOTP(user.mfa_secret)  # type: ignore[arg-type]
    if not totp.verify(payload.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid confirmation code"
        )
        
    user.is_mfa_enabled = True  # type: ignore[assignment]
    db.add(user)
    
    return {"detail": "Multi-factor authentication successfully enabled"}


@router.get(
    "/me",
    response_model=UserResponse
)
async def get_me(user: User = Depends(get_current_user)) -> User:
    """
    Retrieves information about the current authenticated user profile.
    """
    return user
