"""Restaurant partner dashboard endpoints with strict ownership isolation."""

from flask import Blueprint, g, jsonify, request

from database import db
from models import Category, FoodListing, Order
from models.user import utcnow
from services.order_service import update_order_status_by_restaurant
from services.stats_service import get_restaurant_stats
from services.upload_service import save_uploaded_image
from utils.decorators import restaurant_owner_required
from utils.validators import (
    clean_str,
    is_valid_phone,
    parse_bool,
    parse_int_range,
    parse_iso_datetime,
    parse_positive_float,
)

restaurant_bp = Blueprint("restaurant", __name__, url_prefix="/api/restaurant")


def _sanitize_image_url(raw_url: str) -> str:
    url = clean_str(raw_url, 300)
    if not url:
        return ""
    if url.startswith("/api/uploads/") or url.startswith("https://") or url.startswith("http://"):
        return url
    return ""


def _extract_listing_payload():
    """Accept either multipart/form-data (with optional image file) or JSON."""
    if request.content_type and "multipart/form-data" in request.content_type:
        return request.form, request.files.get("image")
    return request.get_json(silent=True) or {}, None


@restaurant_bp.get("/stats")
@restaurant_owner_required
def stats():
    return jsonify(get_restaurant_stats(g.current_restaurant.id))


@restaurant_bp.get("/profile")
@restaurant_owner_required
def get_profile():
    return jsonify({"restaurant": g.current_restaurant.to_dict(include_stats=True)})


@restaurant_bp.put("/profile")
@restaurant_owner_required
def update_profile():
    data = request.get_json(silent=True) or {}
    restaurant = g.current_restaurant

    name = clean_str(data.get("name"), 150)
    address = clean_str(data.get("address"), 300)
    phone = clean_str(data.get("phone"), 25)

    if name and len(name) < 2:
        return jsonify({"error": "Restaurant name must be at least 2 characters."}), 400
    if address and len(address) < 5:
        return jsonify({"error": "Please enter a complete pickup address."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Please enter a valid phone number."}), 400

    if name:
        restaurant.name = name
    if address:
        restaurant.address = address
    if "description" in data:
        restaurant.description = clean_str(data.get("description"), 600)
    if "area" in data and clean_str(data.get("area"), 100):
        restaurant.area = clean_str(data.get("area"), 100)
    if "phone" in data:
        restaurant.phone = phone
    if "cuisine_type" in data:
        restaurant.cuisine_type = clean_str(data.get("cuisine_type"), 100)
    if "pickup_notes" in data:
        restaurant.pickup_notes = clean_str(data.get("pickup_notes"), 300)

    db.session.commit()
    return jsonify(
        {
            "message": "Restaurant profile updated.",
            "restaurant": restaurant.to_dict(include_stats=True),
        }
    )


@restaurant_bp.post("/upload")
@restaurant_owner_required
def upload_image():
    file_obj = request.files.get("image")
    image_url, err = save_uploaded_image(file_obj)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"image_url": image_url}), 201


@restaurant_bp.get("/listings")
@restaurant_owner_required
def list_own_listings():
    status = request.args.get("status", "").strip()
    search = request.args.get("search", "").strip()

    query = FoodListing.query.filter_by(restaurant_id=g.current_restaurant.id)
    if search:
        query = query.filter(FoodListing.name.ilike(f"%{search}%"))
    listings = query.order_by(FoodListing.created_at.desc()).all()

    if status and status != "all":
        listings = [l for l in listings if l.effective_status == status]

    return jsonify({"listings": [l.to_dict() for l in listings]})


@restaurant_bp.get("/listings/<int:listing_id>")
@restaurant_owner_required
def get_own_listing(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    if listing.restaurant_id != g.current_restaurant.id:
        return jsonify({"error": "You can only access your own restaurant's listings."}), 403
    return jsonify({"listing": listing.to_dict()})


@restaurant_bp.post("/listings")
@restaurant_owner_required
def create_listing():
    data, image_file = _extract_listing_payload()

    name = clean_str(data.get("name"), 160)
    description = clean_str(data.get("description"), 1200)
    ingredients = clean_str(data.get("ingredients"), 800)
    allergens = clean_str(data.get("allergens"), 250) or "None declared"
    storage_instructions = clean_str(data.get("storage_instructions"), 250) or "Refrigerate promptly after pickup."
    dietary_type = clean_str(data.get("dietary_type", "veg"), 20).lower()
    unit_label = clean_str(data.get("unit_label", "box"), 40) or "box"

    if len(name) < 2:
        return jsonify({"error": "Food name is required (at least 2 characters)."}), 400
    if len(description) < 10:
        return jsonify({"error": "Please add a short food description (at least 10 characters)."}), 400
    if len(ingredients) < 3:
        return jsonify({"error": "Please provide ingredient details for food safety transparency."}), 400
    if dietary_type not in ("veg", "non-veg", "vegan", "egg"):
        return jsonify({"error": "Dietary type must be veg, non-veg, vegan, or egg."}), 400

    try:
        category_id = int(data.get("category_id"))
    except (TypeError, ValueError):
        return jsonify({"error": "Please select a valid food category."}), 400
    if not db.session.get(Category, category_id):
        return jsonify({"error": "Selected food category does not exist."}), 400

    original_price, err = parse_positive_float(data.get("original_price"), "Original price")
    if err:
        return jsonify({"error": err}), 400
    discounted_price, err = parse_positive_float(data.get("discounted_price"), "Discounted price")
    if err:
        return jsonify({"error": err}), 400
    if discounted_price >= original_price:
        return jsonify({"error": "Discounted price must be lower than the original price."}), 400

    quantity, err = parse_int_range(data.get("quantity_available"), "Quantity", min_val=1, max_val=500)
    if err:
        return jsonify({"error": err}), 400

    est_weight = data.get("estimated_weight_kg") or 0.5
    estimated_weight_kg, err = parse_positive_float(est_weight, "Estimated weight (kg)")
    if err:
        return jsonify({"error": err}), 400

    pickup_start, err = parse_iso_datetime(data.get("pickup_start"), "Pickup start time")
    if err:
        return jsonify({"error": err}), 400
    pickup_end, err = parse_iso_datetime(data.get("pickup_end"), "Pickup end time")
    if err:
        return jsonify({"error": err}), 400
    consume_by, err = parse_iso_datetime(data.get("consume_by"), "Consume-by deadline")
    if err:
        return jsonify({"error": err}), 400

    now = utcnow()
    if pickup_end <= pickup_start:
        return jsonify({"error": "Pickup end time must be after pickup start time."}), 400
    if pickup_end <= now:
        return jsonify({"error": "Pickup end time must be in the future. Expired food cannot be listed."}), 400
    if consume_by < pickup_end:
        return jsonify({"error": "Consume-by deadline must be at or after the pickup end time."}), 400

    image_url = _sanitize_image_url(data.get("image_url"))
    if image_file and image_file.filename:
        uploaded_url, upload_err = save_uploaded_image(image_file)
        if upload_err:
            return jsonify({"error": upload_err}), 400
        image_url = uploaded_url

    listing = FoodListing(
        restaurant_id=g.current_restaurant.id,
        category_id=category_id,
        name=name,
        description=description,
        ingredients=ingredients,
        allergens=allergens,
        storage_instructions=storage_instructions,
        dietary_type=dietary_type,
        original_price=original_price,
        discounted_price=discounted_price,
        quantity_available=quantity,
        initial_quantity=quantity,
        unit_label=unit_label,
        estimated_weight_kg=estimated_weight_kg,
        pickup_start=pickup_start,
        pickup_end=pickup_end,
        consume_by=consume_by,
        image_url=image_url or "/api/uploads/surprise_bag.jpg",
        status="active",
        is_featured=parse_bool(data.get("is_featured"), default=False),
    )
    db.session.add(listing)
    db.session.commit()
    return jsonify({"message": "Surplus food listing created.", "listing": listing.to_dict()}), 201


@restaurant_bp.put("/listings/<int:listing_id>")
@restaurant_owner_required
def update_listing(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    if listing.restaurant_id != g.current_restaurant.id:
        return jsonify({"error": "You cannot edit another restaurant's listing."}), 403

    data, image_file = _extract_listing_payload()

    if "name" in data:
        name = clean_str(data.get("name"), 160)
        if len(name) < 2:
            return jsonify({"error": "Food name must be at least 2 characters."}), 400
        listing.name = name

    if "description" in data:
        desc = clean_str(data.get("description"), 1200)
        if len(desc) < 10:
            return jsonify({"error": "Description must be at least 10 characters."}), 400
        listing.description = desc

    if "ingredients" in data:
        ing = clean_str(data.get("ingredients"), 800)
        if len(ing) < 3:
            return jsonify({"error": "Ingredients are required for food safety."}), 400
        listing.ingredients = ing

    if "allergens" in data:
        listing.allergens = clean_str(data.get("allergens"), 250) or "None declared"
    if "storage_instructions" in data:
        listing.storage_instructions = clean_str(data.get("storage_instructions"), 250)
    if "unit_label" in data and clean_str(data.get("unit_label"), 40):
        listing.unit_label = clean_str(data.get("unit_label"), 40)

    if "dietary_type" in data:
        dt = clean_str(data.get("dietary_type"), 20).lower()
        if dt not in ("veg", "non-veg", "vegan", "egg"):
            return jsonify({"error": "Invalid dietary type."}), 400
        listing.dietary_type = dt

    if "category_id" in data:
        try:
            cat_id = int(data.get("category_id"))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid category ID."}), 400
        if not db.session.get(Category, cat_id):
            return jsonify({"error": "Category does not exist."}), 400
        listing.category_id = cat_id

    orig_price = listing.original_price
    disc_price = listing.discounted_price
    if "original_price" in data:
        orig_price, err = parse_positive_float(data.get("original_price"), "Original price")
        if err:
            return jsonify({"error": err}), 400
    if "discounted_price" in data:
        disc_price, err = parse_positive_float(data.get("discounted_price"), "Discounted price")
        if err:
            return jsonify({"error": err}), 400
    if disc_price >= orig_price:
        return jsonify({"error": "Discounted price must be lower than original price."}), 400
    listing.original_price = orig_price
    listing.discounted_price = disc_price

    if "estimated_weight_kg" in data:
        weight, err = parse_positive_float(data.get("estimated_weight_kg"), "Estimated weight (kg)")
        if err:
            return jsonify({"error": err}), 400
        listing.estimated_weight_kg = weight

    if "quantity_available" in data:
        qty, err = parse_int_range(data.get("quantity_available"), "Quantity", min_val=0, max_val=500)
        if err:
            return jsonify({"error": err}), 400
        listing.quantity_available = qty
        if qty > listing.initial_quantity:
            listing.initial_quantity = qty
        if qty == 0:
            listing.status = "sold_out"
        elif (
            listing.status == "sold_out"
            and qty > 0
            and listing.pickup_end > utcnow()
            and listing.consume_by > utcnow()
        ):
            listing.status = "active"

    p_start, p_end, c_by = listing.pickup_start, listing.pickup_end, listing.consume_by
    if "pickup_start" in data:
        p_start, err = parse_iso_datetime(data.get("pickup_start"), "Pickup start time")
        if err:
            return jsonify({"error": err}), 400
    if "pickup_end" in data:
        p_end, err = parse_iso_datetime(data.get("pickup_end"), "Pickup end time")
        if err:
            return jsonify({"error": err}), 400
    if "consume_by" in data:
        c_by, err = parse_iso_datetime(data.get("consume_by"), "Consume-by deadline")
        if err:
            return jsonify({"error": err}), 400

    if p_end <= p_start:
        return jsonify({"error": "Pickup end time must be after pickup start time."}), 400
    if c_by < p_end:
        return jsonify({"error": "Consume-by deadline must be at or after pickup end time."}), 400
    listing.pickup_start, listing.pickup_end, listing.consume_by = p_start, p_end, c_by

    if "status" in data:
        new_status = clean_str(data.get("status"), 20).lower()
        if new_status not in ("active", "sold_out", "paused"):
            return jsonify({"error": "Status must be active, sold_out, or paused."}), 400
        if new_status == "active" and (listing.pickup_end <= utcnow() or listing.consume_by <= utcnow()):
            return jsonify({"error": "Cannot reactivate a listing past its safe pickup deadline."}), 400
        if new_status == "sold_out":
            listing.quantity_available = 0
        listing.status = new_status

    if "is_featured" in data:
        listing.is_featured = parse_bool(data.get("is_featured"), listing.is_featured)

    if image_file and image_file.filename:
        uploaded_url, upload_err = save_uploaded_image(image_file)
        if upload_err:
            return jsonify({"error": upload_err}), 400
        listing.image_url = uploaded_url
    elif "image_url" in data:
        sanitized = _sanitize_image_url(data.get("image_url"))
        if sanitized:
            listing.image_url = sanitized

    db.session.commit()
    return jsonify({"message": "Listing updated successfully.", "listing": listing.to_dict()})


@restaurant_bp.post("/listings/<int:listing_id>/sold-out")
@restaurant_owner_required
def mark_sold_out(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    if listing.restaurant_id != g.current_restaurant.id:
        return jsonify({"error": "You cannot modify another restaurant's listing."}), 403
    listing.status = "sold_out"
    listing.quantity_available = 0
    db.session.commit()
    return jsonify({"message": "Listing marked as sold out.", "listing": listing.to_dict()})


@restaurant_bp.delete("/listings/<int:listing_id>")
@restaurant_owner_required
def delete_listing(listing_id: int):
    listing = db.session.get(FoodListing, listing_id)
    if not listing:
        return jsonify({"error": "Listing not found."}), 404
    if listing.restaurant_id != g.current_restaurant.id:
        return jsonify({"error": "You cannot delete another restaurant's listing."}), 403

    db.session.delete(listing)
    db.session.commit()
    return jsonify({"message": "Listing deleted successfully."})


@restaurant_bp.get("/orders")
@restaurant_owner_required
def list_restaurant_orders():
    status = request.args.get("status", "").strip()
    query = Order.query.filter_by(restaurant_id=g.current_restaurant.id)
    if status and status != "all":
        query = query.filter_by(status=status)
    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]})


@restaurant_bp.put("/orders/<int:order_id>/status")
@restaurant_owner_required
def change_order_status(order_id: int):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    if order.restaurant_id != g.current_restaurant.id:
        return jsonify({"error": "You cannot modify another restaurant's order."}), 403

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 25).lower()
    reason = clean_str(data.get("reason"), 250)

    updated, err, status_code = update_order_status_by_restaurant(order, new_status, reason)
    if err:
        return jsonify({"error": err}), status_code

    return jsonify(
        {
            "message": f"Order status updated to {new_status.replace('_', ' ')}.",
            "order": updated.to_dict(),
        }
    )
