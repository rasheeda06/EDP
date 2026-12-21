"""Flask route blueprints package."""

from .auth_routes import auth_bp
from .public_routes import public_bp
from .food_routes import food_bp
from .order_routes import order_bp
from .restaurant_routes import restaurant_bp
from .admin_routes import admin_bp

__all__ = [
    "auth_bp",
    "public_bp",
    "food_bp",
    "order_bp",
    "restaurant_bp",
    "admin_bp",
]
