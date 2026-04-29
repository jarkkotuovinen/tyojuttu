import json
import jwt
import requests
from typing import Optional
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from .config import settings

# HTTP Bearer security scheme - make it optional in development
security = HTTPBearer(auto_error=False)

# Cache for Cognito public keys
_jwks_cache = None


def get_cognito_public_keys():
    """Fetch and cache Cognito public keys"""
    global _jwks_cache
    if _jwks_cache is None:
        url = f"https://cognito-idp.{settings.AWS_REGION}.amazonaws.com/{settings.USER_POOL_ID}/.well-known/jwks.json"
        response = requests.get(url)
        response.raise_for_status()
        _jwks_cache = response.json()
    return _jwks_cache


def get_public_key(token):
    """Get the public key for JWT token verification"""
    # Decode header without verification to get the key id
    headers = jwt.get_unverified_header(token)
    kid = headers["kid"]

    # Find the key in JWKS
    jwks = get_cognito_public_keys()
    for key in jwks["keys"]:
        if key["kid"] == kid:
            # Convert JWK to PEM format
            from jwt.algorithms import RSAAlgorithm
            return RSAAlgorithm.from_jwk(json.dumps(key))

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Public key not found",
    )


def verify_token(token: str) -> dict:
    """Verify and decode JWT token from Cognito"""
    # Skip verification in development mode without valid Cognito config
    if settings.ENVIRONMENT == 'dev' and (not settings.USER_POOL_ID or settings.USER_POOL_ID == 'us-east-1_CHANGEME'):
        # Return mock user for development
        return {
            "sub": "dev-user-123",
            "username": "devuser",
            "email": "dev@example.com",
            "token_use": "access",
            "cognito:groups": ["users"],
        }
    
    try:
        # Get the public key
        public_key = get_public_key(token)

        # Verify and decode the token
        payload = jwt.decode(
            token,
            public_key,
            algorithms=[settings.JWT_ALGORITHM],
            options={"verify_exp": True, "verify_aud": False},
        )

        # Verify token use
        if payload.get("token_use") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token use",
            )

        return payload

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired",
        )
    except jwt.InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}",
        )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
) -> dict:
    """Dependency to get current authenticated user"""
    # In development mode without Cognito, return mock user
    if settings.ENVIRONMENT == 'dev' and (not settings.USER_POOL_ID or settings.USER_POOL_ID == 'us-east-1_CHANGEME'):
        if not credentials:
            return {
                "user_id": "dev-user-123",
                "username": "devuser",
                "email": "dev@example.com",
                "groups": ["users"],
            }
    
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No authorization token provided",
        )
    
    token = credentials.credentials
    payload = verify_token(token)

    return {
        "user_id": payload.get("sub"),
        "username": payload.get("username"),
        "email": payload.get("email"),
        "groups": payload.get("cognito:groups", []),
    }


def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security),
) -> Optional[dict]:
    """Dependency to get current user, but allow unauthenticated requests"""
    if not credentials:
        return None
    return get_current_user(credentials)


def require_role(allowed_roles: list[str]):
    """Dependency to require specific roles"""

    def role_checker(current_user: dict = Security(get_current_user)) -> dict:
        user_groups = current_user.get("groups", [])
        if not any(role in user_groups for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user

    return role_checker
