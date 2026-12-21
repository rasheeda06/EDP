"""Input validation and datetime parsing helpers."""

import re
from datetime import datetime, timezone
from typing import Optional, Tuple

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
PHONE_REGEX = re.compile(r"^[0-9+\-\s()]{7,20}$")


def clean_str(value, max_len: int = 500) -> str:
    if value is None:
        return ""
    return str(value).strip()[:max_len]


def is_valid_email(email: str) -> bool:
    return bool(email and len(email) <= 180 and EMAIL_REGEX.match(email))


def is_valid_phone(phone: str) -> bool:
    if not phone:
        return True
    return bool(PHONE_REGEX.match(phone))


def validate_password(password: str) -> Optional[str]:
    if not password or len(password) < 8:
        return "Password must be at least 8 characters long."
    if len(password) > 128:
        return "Password must be 128 characters or fewer."
    if not re.search(r"[A-Za-z]", password) or not re.search(r"[0-9]", password):
        return "Password must contain at least one letter and one number."
    return None


def parse_positive_float(value, field_name: str) -> Tuple[Optional[float], Optional[str]]:
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None, f"{field_name} must be a valid number."
    if parsed <= 0:
        return None, f"{field_name} must be greater than zero."
    if parsed > 100000:
        return None, f"{field_name} is unusually large."
    return round(parsed, 2), None


def parse_int_range(
    value, field_name: str, min_val: int = 0, max_val: int = 10000
) -> Tuple[Optional[int], Optional[str]]:
    try:
        parsed = int(value)
        if str(value).strip() != str(parsed) and isinstance(value, str) and "." in value:
            return None, f"{field_name} must be a whole number."
    except (TypeError, ValueError):
        return None, f"{field_name} must be a whole number."
    if parsed < min_val or parsed > max_val:
        return None, f"{field_name} must be between {min_val} and {max_val}."
    return parsed, None


def parse_iso_datetime(value, field_name: str) -> Tuple[Optional[datetime], Optional[str]]:
    """Parse ISO-8601 or HTML datetime-local string into timezone-naive UTC datetime."""
    if not value or not isinstance(value, str):
        return None, f"{field_name} is required."
    raw = value.strip()
    try:
        if raw.endswith("Z"):
            raw = raw[:-1] + "+00:00"
        dt = datetime.fromisoformat(raw)
        if dt.tzinfo is not None:
            dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt, None
    except ValueError:
        return None, f"{field_name} must be a valid date and time."


def parse_bool(value, default: bool = False) -> bool:
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("true", "1", "yes", "on")
