"""Authentication and user profile endpoints."""

from flask import Blueprint, current_app, g, jsonify, request

from database import db
from models import Restaurant, User
from services.auth_service import create_access_token
from utils.decorators import auth_required
from utils.validators import clean_str, is_valid_email, is_valid_phone, validate_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    role = clean_str(data.get("role", "customer"), 20).lower()

    # Admin registration is strictly forbidden from public endpoints.
    if role == "admin":
        return jsonify({"error": "Admin accounts cannot be registered publicly."}), 403
    if role not in ("customer", "restaurant"):
        return jsonify({"error": "Role must be either 'customer' or 'restaurant'."}), 400

    full_name = clean_str(data.get("full_name"), 120)
    email = clean_str(data.get("email"), 180).lower()
    password = data.get("password") or ""
    phone = clean_str(data.get("phone"), 25)
    address = clean_str(data.get("address"), 300)

    if len(full_name) < 2:
        return jsonify({"error": "Please enter your full name (at least 2 characters)."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    pwd_err = validate_password(password)
    if pwd_err:
        return jsonify({"error": pwd_err}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Please enter a valid phone number."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    # Additional validation when registering as a restaurant owner.
    restaurant_name = clean_str(data.get("restaurant_name"), 150)
    restaurant_address = clean_str(data.get("restaurant_address"), 300)
    restaurant_area = clean_str(data.get("restaurant_area"), 100) or "Bengaluru"
    cuisine_type = clean_str(data.get("cuisine_type"), 100)
    restaurant_description = clean_str(data.get("restaurant_description"), 600)
    pickup_notes = clean_str(data.get("pickup_notes"), 300)

    if role == "restaurant":
        if len(restaurant_name) < 2:
            return jsonify({"error": "Restaurant name is required."}), 400
        if len(restaurant_address) < 5:
            return jsonify({"error": "Restaurant pickup address is required."}), 400

    try:
        user = User(
            full_name=full_name,
            email=email,
            phone=phone,
            address=address or restaurant_address,
            role=role,
            is_active=True,
        )
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        if role == "restaurant":
            restaurant = Restaurant(
                owner_id=user.id,
                name=restaurant_name,
                description=restaurant_description
                or "Local food partner rescuing fresh surplus meals.",
                address=restaurant_address,
                area=restaurant_area,
                city="Bengaluru",
                phone=phone,
                cuisine_type=cuisine_type or "Mixed Cuisine",
                pickup_notes=pickup_notes
                or "Please show your order pickup code at the main counter.",
                is_verified=True,
                is_active=True,
            )
            db.session.add(restaurant)

        db.session.commit()
        token = create_access_token(user.id, user.role)
        return (
            jsonify(
                {
                    "message": "Account created successfully.",
                    "token": token,
                    "user": user.to_dict(include_restaurant=True),
                }
            ),
            201,
        )
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Registration failed")
        return jsonify({"error": "Registration failed due to a server error. Please try again."}), 500


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 180).lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401
    if not user.is_active:
        return jsonify({"error": "This account has been deactivated. Contact support."}), 403

    token = create_access_token(user.id, user.role)
    return jsonify(
        {
            "message": "Logged in successfully.",
            "token": token,
            "user": user.to_dict(include_restaurant=True),
        }
    )


@auth_bp.get("/me")
@auth_required
def get_me():
    return jsonify({"user": g.current_user.to_dict(include_restaurant=True)})


@auth_bp.put("/profile")
@auth_required
def update_profile():
    data = request.get_json(silent=True) or {}
    full_name = clean_str(data.get("full_name"), 120)
    phone = clean_str(data.get("phone"), 25)
    address = clean_str(data.get("address"), 300)

    if full_name and len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not is_valid_phone(phone):
        return jsonify({"error": "Please enter a valid phone number."}), 400

    user = g.current_user
    if full_name:
        user.full_name = full_name
    if "phone" in data:
        user.phone = phone
    if "address" in data:
        user.address = address

    db.session.commit()
    return jsonify(
        {
            "message": "Profile updated successfully.",
            "user": user.to_dict(include_restaurant=True),
        }
    )


@auth_bp.put("/change-password")
@auth_required
def change_password():
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    user = g.current_user
    if not user.check_password(current_password):
        return jsonify({"error": "Current password is incorrect."}), 400
    pwd_err = validate_password(new_password)
    if pwd_err:
        return jsonify({"error": pwd_err}), 400

    user.set_password(new_password)
    db.session.commit()
    return jsonify({"message": "Password changed successfully."})
