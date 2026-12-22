"""Application configuration loaded from environment variables."""

import os
import secrets
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _get_secret(env_key: str) -> str:
    value = os.environ.get(env_key, "").strip()
    if value and not value.startswith("replace-with-"):
        return value
    if os.environ.get("FLASK_ENV", "development").lower() == "production":
        raise RuntimeError(
            f"Missing required production environment variable: {env_key}"
        )
    # Ephemeral secret for local dev when .env is not configured yet.
    return secrets.token_hex(32)


def _normalize_database_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://") :]
    return url


class Config:
    ENV = os.environ.get("FLASK_ENV", "development").lower()
    DEBUG = (
        False
        if ENV == "production"
        else os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    )
    PORT = int(os.environ.get("PORT", os.environ.get("FLASK_PORT", "5000")))

    SECRET_KEY = _get_secret("SECRET_KEY")
    JWT_SECRET_KEY = _get_secret("JWT_SECRET_KEY")
    JWT_EXPIRY = timedelta(hours=int(os.environ.get("JWT_EXPIRY_HOURS", "24")))

    INSTANCE_DIR = BASE_DIR / "instance"
    INSTANCE_DIR.mkdir(parents=True, exist_ok=True)

    _default_db = f"sqlite:///{(INSTANCE_DIR / 'second_serve.db').as_posix()}"
    SQLALCHEMY_DATABASE_URI = _normalize_database_url(
        os.environ.get("DATABASE_URL", _default_db).strip()
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"connect_args": {"check_same_thread": False, "timeout": 15}}
        if SQLALCHEMY_DATABASE_URI.startswith("sqlite")
        else {"pool_pre_ping": True}
    )

    CORS_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    SEED_UPLOAD_FOLDER = BASE_DIR / "uploads"
    UPLOAD_FOLDER = Path(
        os.environ.get("UPLOAD_FOLDER", str(SEED_UPLOAD_FOLDER))
    ).resolve()
    UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_UPLOAD_SIZE_MB", "5")) * 1024 * 1024


class TestConfig(Config):
    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SECRET_KEY = "test-secret-key-not-for-production"
    JWT_SECRET_KEY = "test-jwt-secret-key-not-for-production"
    SQLALCHEMY_ENGINE_OPTIONS = {}
