"""Admin dashboard and management endpoints (strictly admin role protected)."""

from flask import Blueprint, jsonify, request

from database import db
from models import ContactMessage, FoodListing, Order, Restaurant, User
from services.stats_service import get_admin_stats
from utils.decorators import role_required
from utils.validators import clean_str, parse_bool

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/stats")
@role_required("admin")
def stats():
    return jsonify(get_admin_stats())


@admin_bp.get("/customers")
@role_required("admin")
def list_customers():
    search = request.args.get("search", "").strip()
    query = User.query.filter_by(role="customer")
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (User.full_name.ilike(pattern)) | (User.email.ilike(pattern))
        )
    customers = query.order_by(User.created_at.desc()).all()
    result = []
    for user in customers:
        data = user.to_dict()
        data["orders_count"] = user.orders.count()
        data["total_spent"] = round(
            sum(o.total_amount for o in user.orders.filter_by(status="completed").all()), 2
        )
        result.append(data)
    return jsonify({"customers": result})


@admin_bp.put("/users/<int:user_id>/status")
@role_required("admin")
def toggle_user_status(user_id: int):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404
    if user.role == "admin":
        return jsonify({"error": "Admin accounts cannot be deactivated here."}), 400
    data = request.get_json(silent=True) or {}
    user.is_active = parse_bool(data.get("is_active"), not user.is_active)
    db.session.commit()
    return jsonify({"message": "User status updated.", "user": user.to_dict()})


@admin_bp.get("/restaurants")
@role_required("admin")
def list_restaurants():
    search = request.args.get("search", "").strip()
    query = Restaurant.query
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (Restaurant.name.ilike(pattern)) | (Restaurant.area.ilike(pattern))
        )
    restaurants = query.order_by(Restaurant.created_at.desc()).all()
    result = []
    for r in restaurants:
        data = r.to_dict(include_stats=True)
        data["owner_name"] = r.owner.full_name if r.owner else ""
        data["owner_email"] = r.owner.email if r.owner else ""
        result.append(data)
    return jsonify({"restaurants": result})


@admin_bp.put("/restaurants/<int:restaurant_id>")
@role_required("admin")
def update_restaurant(restaurant_id: int):
    restaurant = db.session.get(Restaurant, restaurant_id)
    if not restaurant:
        return jsonify({"error": "Restaurant not found."}), 404
    data = request.get_json(silent=True) or {}
    if "is_active" in data:
        restaurant.is_active = parse_bool(data.get("is_active"), restaurant.is_active)
    if "is_verified" in data:
        restaurant.is_verified = parse_bool(data.get("is_verified"), restaurant.is_verified)
    db.session.commit()
    return jsonify(
        {
            "message": "Restaurant updated.",
            "restaurant": restaurant.to_dict(include_stats=True),
        }
    )


@admin_bp.get("/listings")
@role_required("admin")
def list_all_listings():
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "").strip()
    query = FoodListing.query
    if search:
        query = query.filter(FoodListing.name.ilike(f"%{search}%"))
    listings = query.order_by(FoodListing.created_at.desc()).all()
    if status and status != "all":
        listings = [l for l in listings if l.effective_status == status]
    return jsonify({"listings": [l.to_dict() for l in listings]})


@admin_bp.put("/listings/<int:listing_id>/status")
@role_required("admin")
def update_listing_status(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 20).lower()
    if new_status not in ("active", "paused", "sold_out", "expired"):
        return jsonify({"error": "Invalid listing status."}), 400
    if new_status == "active" and listing.is_expired:
        return jsonify({"error": "Cannot resume a listing past its safe pickup deadline."}), 400
    listing.status = new_status
    if "is_featured" in data:
        listing.is_featured = parse_bool(data.get("is_featured"), listing.is_featured)
    db.session.commit()
    return jsonify({"message": "Listing updated.", "listing": listing.to_dict()})


@admin_bp.delete("/listings/<int:listing_id>")
@role_required("admin")
def delete_listing(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    db.session.delete(listing)
    db.session.commit()
    return jsonify({"message": "Listing removed."})


@admin_bp.get("/orders")
@role_required("admin")
def list_all_orders():
    status = request.args.get("status", "").strip()
    query = Order.query
    if status and status != "all":
        query = query.filter_by(status=status)
    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]})


@admin_bp.get("/messages")
@role_required("admin")
def list_contact_messages():
    messages = ContactMessage.query.order_by(ContactMessage.created_at.desc()).all()
    return jsonify({"messages": [m.to_dict() for m in messages]})


@admin_bp.put("/messages/<int:msg_id>")
@role_required("admin")
def mark_message_reviewed(msg_id: int):
    msg = db.session.get(ContactMessage, msg_id)
    if not msg:
        return jsonify({"error": "Message not found."}), 404
    msg.status = "reviewed"
    db.session.commit()
    return jsonify({"message": "Inquiry marked reviewed.", "inquiry": msg.to_dict()})
