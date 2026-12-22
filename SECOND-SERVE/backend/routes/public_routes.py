"""Public marketplace metadata, restaurants, impact stats, contact, and uploads."""

from pathlib import Path
from flask import Blueprint, current_app, jsonify, request, send_from_directory

from database import db
from models import Category, ContactMessage, Restaurant
from services.stats_service import get_public_impact_stats
from utils.validators import clean_str, is_valid_email

public_bp = Blueprint("public", __name__, url_prefix="/api")


@public_bp.get("/health")
def health():
    return jsonify({"status": "ok", "service": "SECOND SERVE API"})


@public_bp.get("/categories")
def list_categories():
    categories = Category.query.order_by(Category.name.asc()).all()
    return jsonify(
        {"categories": [cat.to_dict(include_count=True) for cat in categories]}
    )


@public_bp.get("/restaurants")
def list_restaurants():
    restaurants = (
        Restaurant.query.filter_by(is_active=True)
        .order_by(Restaurant.name.asc())
        .all()
    )
    return jsonify(
        {"restaurants": [r.to_dict(include_stats=True) for r in restaurants]}
    )


@public_bp.get("/stats/impact")
def impact_stats():
    return jsonify(get_public_impact_stats())


@public_bp.post("/contact")
def submit_contact():
    data = request.get_json(silent=True) or {}
    name = clean_str(data.get("name"), 120)
    email = clean_str(data.get("email"), 180).lower()
    subject = clean_str(data.get("subject"), 200)
    message = clean_str(data.get("message"), 2000)

    if len(name) < 2:
        return jsonify({"error": "Please enter your name."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(subject) < 3:
        return jsonify({"error": "Please provide a short subject."}), 400
    if len(message) < 10:
        return jsonify({"error": "Message must be at least 10 characters."}), 400

    entry = ContactMessage(name=name, email=email, subject=subject, message=message)
    db.session.add(entry)
    db.session.commit()
    return (
        jsonify(
            {
                "message": "Thank you for contacting Second Serve! Our team has received your inquiry.",
                "inquiry": entry.to_dict(),
            }
        ),
        201,
    )


@public_bp.get("/uploads/<path:filename>")
def serve_upload(filename):
    candidate_dirs = [
        Path(current_app.config["UPLOAD_FOLDER"]).resolve(),
        Path(current_app.config.get("SEED_UPLOAD_FOLDER", current_app.config["UPLOAD_FOLDER"])).resolve(),
    ]
    for directory in candidate_dirs:
        target = (directory / filename).resolve()
        # Prevent path traversal outside allowed upload directories.
        if directory in target.parents and target.is_file():
            return send_from_directory(directory, target.name)
    return jsonify({"error": "Image not found."}), 404
