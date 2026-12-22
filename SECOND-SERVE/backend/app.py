"""Flask application factory for SECOND SERVE."""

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

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=app.config["PORT"], debug=app.config["DEBUG"])
