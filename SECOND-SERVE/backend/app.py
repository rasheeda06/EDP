"""Flask application factory for SECOND SERVE."""

import os
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge

from config import Config
from database import db
from routes import (
    admin_bp,
    auth_bp,
    food_bp,
    order_bp,
    public_bp,
    restaurant_bp,
)


def _ensure_default_categories() -> None:
    """Ensure core food categories exist on a fresh database so restaurants can list food."""
    from sqlalchemy.exc import IntegrityError
    from models import Category

    defaults = [
        ("Bakery & Pastries", "bakery-pastries", "Fresh breads, croissants, buns and rolls from local bakeries.", "croissant"),
        ("Meals & Thalis", "meals-thalis", "Hearty lunch and dinner boxes prepared fresh the same day.", "utensils"),
        ("Café & Sandwiches", "cafe-sandwiches", "Artisan sandwiches, paninis, focaccia and café bites.", "coffee"),
        ("Desserts & Sweets", "desserts-sweets", "Brownies, cakes, tarts and mithai packed safely for pickup.", "cake"),
        ("Healthy Bowls", "healthy-bowls", "Nutritious salads, grain bowls and millet meals.", "salad"),
        ("Snacks & Savouries", "snacks-savouries", "Puffs, samosas, quiches and evening tea-time savouries.", "flame"),
        ("Surprise Bags", "surprise-bags", "Curated chef-selected surplus bags with great value.", "gift"),
    ]
    for name, slug, desc, icon in defaults:
        if not Category.query.filter_by(slug=slug).first():
            db.session.add(Category(name=name, slug=slug, description=desc, icon=icon))
            try:
                db.session.commit()
            except IntegrityError:
                db.session.rollback()


def _bootstrap_initial_admin() -> None:
    """
    Secure one-time admin bootstrap via environment variables.

    Runs only when zero admin accounts exist in the database and both
    BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD are explicitly set.
    Never logs credentials, never overwrites existing users, and never
    escalates an existing customer/restaurant account.
    """
    email = os.environ.get("BOOTSTRAP_ADMIN_EMAIL", "").strip().lower()
    password = os.environ.get("BOOTSTRAP_ADMIN_PASSWORD", "")
    name = os.environ.get("BOOTSTRAP_ADMIN_NAME", "Platform Admin").strip() or "Platform Admin"
    if not email or not password:
        return

    from sqlalchemy.exc import IntegrityError
    from models import User
    from utils.validators import is_valid_email, validate_password

    if User.query.filter_by(role="admin").count() > 0:
        return
    if not is_valid_email(email):
        return
    if validate_password(password):
        return
    if User.query.filter_by(email=email).first():
        return

    admin = User(
        full_name=name[:120],
        email=email,
        phone="",
        address="Second Serve Admin",
        role="admin",
        is_active=True,
        is_sample=False,
    )
    admin.set_password(password)
    db.session.add(admin)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    db.init_app(app)

    # Register API blueprints
    app.register_blueprint(public_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(food_bp)
    app.register_blueprint(order_bp)
    app.register_blueprint(restaurant_bp)
    app.register_blueprint(admin_bp)

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    @app.get("/")
    def index():
        return jsonify(
            {
                "name": "SECOND SERVE API",
                "tagline": "Good Food Deserves Another Chance.",
                "status": "running",
                "docs_hint": "Use /api/health, /api/foods, /api/categories, /api/restaurants",
            }
        )

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "The requested API endpoint was not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed for this endpoint."}), 405

    @app.errorhandler(RequestEntityTooLarge)
    def file_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds the maximum allowed size (5 MB)."}), 413

    @app.errorhandler(500)
    def internal_error(_err):
        db.session.rollback()
        return jsonify({"error": "An unexpected server error occurred."}), 500

    with app.app_context():
        db.create_all()
        if not app.config.get("TESTING"):
            _ensure_default_categories()
            _bootstrap_initial_admin()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=app.config["PORT"], debug=app.config["DEBUG"])
