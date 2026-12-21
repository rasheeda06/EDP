"""JWT token generation and verification."""

from datetime import datetime, timezone
from typing import Optional, Tuple

import jwt
from flask import current_app


def create_access_token(user_id: int, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + current_app.config["JWT_EXPIRY"],
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_access_token(token: str) -> Tuple[Optional[dict], Optional[str]]:
    try:
        payload = jwt.decode(
            token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"]
        )
        return payload, None
    except jwt.ExpiredSignatureError:
        return None, "Your session has expired. Please log in again."
    except jwt.InvalidTokenError:
        return None, "Invalid authentication token. Please log in again."
