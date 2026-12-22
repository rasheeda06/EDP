"""Authentication and role-based authorization decorators."""

from functools import wraps
from flask import g, jsonify, request

from database import db
from models import User
from services.auth_service import decode_access_token


def _extract_bearer_token():
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header:
        return None
    parts = auth_header.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1].strip()


def auth_required(fn):
    """Require a valid JWT access token and load current active user into flask.g."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please log in."}), 401

        payload, err = decode_access_token(token)
        if err:
            return jsonify({"error": err}), 401

        user_id = payload.get("sub")
        user = db.session.get(User, int(user_id)) if user_id is not None else None
        if not user:
            return jsonify({"error": "Account not found. Please log in again."}), 401
        if not user.is_active:
            return jsonify({"error": "This account has been deactivated. Contact support."}), 403

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def role_required(*allowed_roles):
    """Require authentication plus one of the specified roles."""

    def decorator(fn):
        @wraps(fn)
        @auth_required
        def wrapper(*args, **kwargs):
            if g.current_user.role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "You do not have permission to access this resource."
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def restaurant_owner_required(fn):
    """Require an authenticated restaurant owner with a registered restaurant profile."""

    @wraps(fn)
    @role_required("restaurant")
    def wrapper(*args, **kwargs):
        restaurant = g.current_user.restaurant
        if not restaurant:
            return (
                jsonify(
                    {"error": "Restaurant profile not found for this account."}
                ),
                404,
            )
        g.current_restaurant = restaurant
        return fn(*args, **kwargs)

    return wrapper
