"""
Core Security Utilities Module.
Contains cryptographic hashing wrappers utilizing Bcrypt (via Passlib) and JWT operations.
"""

import os
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, Optional
from jose import jwt, JWTError
from passlib.context import CryptContext

# Configuration retrieval for signing operations.
JWT_SECRET = os.getenv("JWT_SECRET_KEY", "super_secure_unpredictable_cryptographic_secret_key_32_bytes")
JWT_ALGO = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))

# Initialize Passlib CryptContext with bcrypt scheme.
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """
    Hashes a plain-text password using the Bcrypt hashing algorithm.
    
    Args:
        password: Plain text password to hash.
        
    Returns:
        The Bcrypt hashed representation.
    """
    return pwd_context.hash(password)


def verify_password(hashed_password: str, password: str) -> bool:
    """
    Verifies a plain-text password against a stored Bcrypt hash.
    
    Args:
        hashed_password: The Bcrypt hash of the password.
        password: The plain text password to verify.
        
    Returns:
        True if the password matches the hash, False otherwise.
    """
    try:
        return pwd_context.verify(password, hashed_password)
    except Exception:
        return False


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """
    Generates a cryptographically signed JSON Web Token (JWT) for authentication.
    
    Args:
        data: Key-value claims to encode inside the token.
        expires_delta: Optional override for token expiration lifespan.
        
    Returns:
        A signed JWT string.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": int(expire.timestamp())})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGO)


def verify_access_token(token: str) -> Optional[Dict[str, Any]]:
    """
    Decodes and validates a JSON Web Token (JWT) using python-jose.
    
    Args:
        token: Signed JWT string to verify.
        
    Returns:
        Dictionary containing token claims if valid, otherwise None.
    """
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except JWTError:
        return None
