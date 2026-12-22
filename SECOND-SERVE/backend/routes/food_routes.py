"""Public food browsing, search, filtering, and detail endpoints."""

from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from database import db
from models import Category, FoodListing, Restaurant
from models.user import utcnow

food_bp = Blueprint("foods", __name__, url_prefix="/api/foods")


@food_bp.get("")
def browse_foods():
    now = utcnow()
    query = (
        FoodListing.query.join(Restaurant, FoodListing.restaurant_id == Restaurant.id)
        .join(Category, FoodListing.category_id == Category.id)
        .filter(
            Restaurant.is_active.is_(True),
            FoodListing.status == "active",
            FoodListing.quantity_available > 0,
            FoodListing.pickup_end > now,
            FoodListing.consume_by > now,
        )
    )

    search = request.args.get("search", "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                FoodListing.name.ilike(pattern),
                FoodListing.description.ilike(pattern),
                Restaurant.name.ilike(pattern),
                Restaurant.area.ilike(pattern),
                Category.name.ilike(pattern),
            )
        )

    category_slug = request.args.get("category", "").strip()
    if category_slug and category_slug != "all":
        query = query.filter(Category.slug == category_slug)

    restaurant_id = request.args.get("restaurant_id", "").strip()
    if restaurant_id and restaurant_id.isdigit():
        query = query.filter(FoodListing.restaurant_id == int(restaurant_id))

    dietary = request.args.get("dietary", "").strip().lower()
    if dietary in ("veg", "non-veg", "vegan", "egg"):
        query = query.filter(FoodListing.dietary_type == dietary)

    area = request.args.get("area", "").strip()
    if area and area != "all":
        query = query.filter(Restaurant.area.ilike(f"%{area}%"))

    min_price = request.args.get("min_price", "").strip()
    if min_price:
        try:
            query = query.filter(FoodListing.discounted_price >= float(min_price))
        except ValueError:
            pass

    max_price = request.args.get("max_price", "").strip()
    if max_price:
        try:
            query = query.filter(FoodListing.discounted_price <= float(max_price))
        except ValueError:
            pass

    featured = request.args.get("featured", "").strip().lower()
    if featured in ("true", "1"):
        query = query.filter(FoodListing.is_featured.is_(True))

    sort = request.args.get("sort", "pickup_soon").strip()
    if sort == "price_asc":
        query = query.order_by(FoodListing.discounted_price.asc())
    elif sort == "price_desc":
        query = query.order_by(FoodListing.discounted_price.desc())
    elif sort == "discount":
        query = query.order_by(
            ((FoodListing.original_price - FoodListing.discounted_price) / FoodListing.original_price).desc()
        )
    elif sort == "newest":
        query = query.order_by(FoodListing.created_at.desc())
    else:
        query = query.order_by(FoodListing.pickup_end.asc())

    limit = request.args.get("limit", "").strip()
    if limit.isdigit():
        query = query.limit(min(int(limit), 100))

    listings = query.all()
    return jsonify({"foods": [item.to_dict() for item in listings], "total": len(listings)})


@food_bp.get("/areas")
def list_areas():
    rows = (
        Restaurant.query.with_entities(Restaurant.area)
        .filter(Restaurant.is_active.is_(True))
        .distinct()
        .order_by(Restaurant.area.asc())
        .all()
    )
    return jsonify({"areas": [row[0] for row in rows if row[0]]})


@food_bp.get("/<int:listing_id>")
def get_food_detail(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Food listing not found."}), 404
    return jsonify({"food": listing.to_dict()})
