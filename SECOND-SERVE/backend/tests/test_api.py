"""Automated API tests covering SECOND SERVE's core workflows and security rules."""

import sys
from datetime import timedelta
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app import create_app
from config import TestConfig
from database import db
from models import Category, User
from models.user import utcnow


@pytest.fixture()
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        # Seed minimal categories and one admin account
        cat_bakery = Category(
            name="Bakery & Pastries",
            slug="bakery-pastries",
            description="Fresh bakery items",
            icon="croissant",
        )
        cat_meals = Category(
            name="Meals & Thalis",
            slug="meals-thalis",
            description="Fresh meal boxes",
            icon="utensils",
        )
        db.session.add_all([cat_bakery, cat_meals])

        admin = User(
            full_name="Test Admin",
            email="admin@test.local",
            role="admin",
            is_active=True,
        )
        admin.set_password("AdminPass123")
        db.session.add(admin)
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _register_customer(client, email="cust@test.local", password="Password123"):
    resp = client.post(
        "/api/auth/register",
        json={
            "role": "customer",
            "full_name": "Test Customer",
            "email": email,
            "password": password,
            "phone": "+91 98450 00001",
        },
    )
    assert resp.status_code == 201, resp.get_json()
    return resp.get_json()["token"], resp.get_json()["user"]


def _register_restaurant(client, email="rest@test.local", name="Demo Bakery"):
    resp = client.post(
        "/api/auth/register",
        json={
            "role": "restaurant",
            "full_name": "Owner Name",
            "email": email,
            "password": "Password123",
            "phone": "+91 80 4000 1234",
            "restaurant_name": name,
            "restaurant_address": "123 MG Road, Bengaluru",
            "restaurant_area": "MG Road",
            "cuisine_type": "Bakery",
        },
    )
    assert resp.status_code == 201, resp.get_json()
    return resp.get_json()["token"], resp.get_json()["user"]


def _login(client, email, password):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["token"]


def _future_listing_payload(category_id=1, qty=5, orig=300, disc=120, name="Sourdough Box"):
    now = utcnow()
    return {
        "name": name,
        "description": "Fresh same-day surplus bakery box.",
        "ingredients": "Wheat flour, water, yeast, butter, salt.",
        "allergens": "Gluten, Dairy",
        "storage_instructions": "Store airtight.",
        "dietary_type": "veg",
        "category_id": category_id,
        "original_price": orig,
        "discounted_price": disc,
        "quantity_available": qty,
        "unit_label": "box",
        "estimated_weight_kg": 0.5,
        "pickup_start": (now + timedelta(hours=1)).isoformat(),
        "pickup_end": (now + timedelta(hours=6)).isoformat(),
        "consume_by": (now + timedelta(hours=12)).isoformat(),
    }


def test_public_admin_registration_blocked(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "role": "admin",
            "full_name": "Sneaky",
            "email": "sneaky@test.local",
            "password": "Password123",
        },
    )
    assert resp.status_code == 403


def test_customer_and_restaurant_auth_and_profile(client):
    c_tok, _ = _register_customer(client)
    r_tok, r_user = _register_restaurant(client)
    assert r_user["role"] == "restaurant"
    assert r_user["restaurant"]["name"] == "Demo Bakery"

    me = client.get("/api/auth/me", headers=_auth_header(c_tok))
    assert me.status_code == 200
    assert me.get_json()["user"]["role"] == "customer"

    upd = client.put(
        "/api/auth/profile",
        headers=_auth_header(c_tok),
        json={"full_name": "Updated Customer", "address": "Indiranagar"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["user"]["full_name"] == "Updated Customer"

    assert client.get("/api/admin/stats", headers=_auth_header(c_tok)).status_code == 403
    assert client.get("/api/admin/stats", headers=_auth_header(r_tok)).status_code == 403

    a_tok = _login(client, "admin@test.local", "AdminPass123")
    admin_stats = client.get("/api/admin/stats", headers=_auth_header(a_tok))
    assert admin_stats.status_code == 200
    assert admin_stats.get_json()["total_customers"] == 1
    assert admin_stats.get_json()["total_restaurants"] == 1


def test_listing_crud_and_ownership_isolation(client):
    r1_tok, _ = _register_restaurant(client, email="r1@test.local", name="Bakery One")
    r2_tok, _ = _register_restaurant(client, email="r2@test.local", name="Bakery Two")

    # Create
    create_resp = client.post(
        "/api/restaurant/listings",
        headers=_auth_header(r1_tok),
        json=_future_listing_payload(name="Croissant Duo"),
    )
    assert create_resp.status_code == 201
    listing_id = create_resp.get_json()["listing"]["id"]

    # Reject expired listing creation
    now = utcnow()
    bad_payload = _future_listing_payload(name="Old Bread")
    bad_payload["pickup_start"] = (now - timedelta(hours=5)).isoformat()
    bad_payload["pickup_end"] = (now - timedelta(hours=2)).isoformat()
    bad_payload["consume_by"] = (now - timedelta(hours=1)).isoformat()
    assert (
        client.post(
            "/api/restaurant/listings",
            headers=_auth_header(r1_tok),
            json=bad_payload,
        ).status_code
        == 400
    )

    # Restaurant 2 CANNOT view/edit/delete Restaurant 1's listing
    assert (
        client.get(f"/api/restaurant/listings/{listing_id}", headers=_auth_header(r2_tok)).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/restaurant/listings/{listing_id}",
            headers=_auth_header(r2_tok),
            json={"name": "Hacked"},
        ).status_code
        == 403
    )
    assert (
        client.delete(f"/api/restaurant/listings/{listing_id}", headers=_auth_header(r2_tok)).status_code
        == 403
    )

    # Restaurant 1 can edit, mark sold out, and delete
    edit_resp = client.put(
        f"/api/restaurant/listings/{listing_id}",
        headers=_auth_header(r1_tok),
        json={"name": "Croissant Trio", "discounted_price": 140},
    )
    assert edit_resp.status_code == 200
    assert edit_resp.get_json()["listing"]["name"] == "Croissant Trio"

    # Search works
    browse = client.get("/api/foods?search=Croissant")
    assert browse.status_code == 200
    assert browse.get_json()["total"] == 1

    sold_out = client.post(
        f"/api/restaurant/listings/{listing_id}/sold-out",
        headers=_auth_header(r1_tok),
    )
    assert sold_out.status_code == 200
    assert sold_out.get_json()["listing"]["quantity_available"] == 0
    assert client.get("/api/foods?search=Croissant").get_json()["total"] == 0

    assert (
        client.delete(f"/api/restaurant/listings/{listing_id}", headers=_auth_header(r1_tok)).status_code
        == 200
    )


def test_order_lifecycle_quantity_idempotency_and_cancellation(client):
    c_tok, _ = _register_customer(client)
    r1_tok, _ = _register_restaurant(client, email="r1@test.local", name="Kitchen One")
    r2_tok, _ = _register_restaurant(client, email="r2@test.local", name="Kitchen Two")

    l_resp = client.post(
        "/api/restaurant/listings",
        headers=_auth_header(r1_tok),
        json=_future_listing_payload(qty=3, orig=300, disc=100, name="Lunch Thali"),
    )
    listing_id = l_resp.get_json()["listing"]["id"]

    # Prevent overselling
    too_many = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={"items": [{"food_listing_id": listing_id, "quantity": 5}], "payment_method": "demo_upi"},
    )
    assert too_many.status_code == 409

    # Valid order with idempotency key
    order_resp = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing_id, "quantity": 2}],
            "payment_method": "demo_upi",
            "idempotency_key": "uniq-key-123",
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.get_json()["primary_order"]
    assert order["total_original_amount"] == 600.0
    assert order["total_amount"] == 200.0
    assert order["total_savings"] == 400.0

    # Duplicate submit with same idempotency key returns same order without double-charging qty
    dup_resp = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing_id, "quantity": 2}],
            "payment_method": "demo_upi",
            "idempotency_key": "uniq-key-123",
        },
    )
    assert dup_resp.status_code == 200
    assert dup_resp.get_json()["primary_order"]["id"] == order["id"]

    detail = client.get(f"/api/foods/{listing_id}").get_json()["food"]
    assert detail["quantity_available"] == 1

    # Restaurant 2 cannot modify Restaurant 1's order
    assert (
        client.put(
            f"/api/restaurant/orders/{order['id']}/status",
            headers=_auth_header(r2_tok),
            json={"status": "confirmed"},
        ).status_code
        == 403
    )

    # Cancel restores quantity
    cancel = client.post(
        f"/api/orders/{order['id']}/cancel",
        headers=_auth_header(c_tok),
        json={"reason": "Changed plans"},
    )
    assert cancel.status_code == 200
    assert cancel.get_json()["order"]["status"] == "cancelled"
    assert client.get(f"/api/foods/{listing_id}").get_json()["food"]["quantity_available"] == 3

    # Place another order and run full restaurant fulfillment cycle
    order2 = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing_id, "quantity": 1}],
            "payment_method": "pay_at_pickup",
        },
    ).get_json()["primary_order"]

    for next_status in ("confirmed", "ready_for_pickup", "completed"):
        upd = client.put(
            f"/api/restaurant/orders/{order2['id']}/status",
            headers=_auth_header(r1_tok),
            json={"status": next_status},
        )
        assert upd.status_code == 200
        assert upd.get_json()["order"]["status"] == next_status

    # Verify restaurant dashboard stats reflect completed order
    stats = client.get("/api/restaurant/stats", headers=_auth_header(r1_tok)).get_json()
    assert stats["completed_orders"] == 1
    assert stats["total_revenue"] == 100.0
    assert stats["food_saved_kg"] == 0.5


def test_security_headers_idempotency_prefix_contact_and_active_counts(app, client):
    # Security headers present
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.headers.get("X-Content-Type-Options") == "nosniff"
    assert health.headers.get("X-Frame-Options") == "DENY"

    # Contact inquiry -> admin review
    contact_resp = client.post(
        "/api/contact",
        json={
            "name": "Priya Test",
            "email": "priya@test.local",
            "subject": "Partner inquiry",
            "message": "We would like to join as a bakery partner.",
        },
    )
    assert contact_resp.status_code == 201
    msg_id = contact_resp.get_json()["inquiry"]["id"]
    a_tok = _login(client, "admin@test.local", "AdminPass123")
    msgs = client.get("/api/admin/messages", headers=_auth_header(a_tok)).get_json()["messages"]
    assert any(m["id"] == msg_id for m in msgs)
    reviewed = client.put(f"/api/admin/messages/{msg_id}", headers=_auth_header(a_tok))
    assert reviewed.status_code == 200
    assert reviewed.get_json()["inquiry"]["status"] == "reviewed"

    # Image URL sanitization blocks javascript: URLs
    r_tok, _ = _register_restaurant(client, email="rsec@test.local", name="Safe Bakery")
    payload = _future_listing_payload(qty=4, name="Safe Croissant")
    payload["image_url"] = "javascript:alert(1)"
    created = client.post(
        "/api/restaurant/listings", headers=_auth_header(r_tok), json=payload
    )
    assert created.status_code == 201
    listing = created.get_json()["listing"]
    assert listing["image_url"] == "/api/uploads/surprise_bag.jpg"

    # Category active_count reflects only active unexpired listings
    cats = client.get("/api/categories").get_json()["categories"]
    bakery = next(c for c in cats if c["slug"] == "bakery-pastries")
    assert bakery["active_count"] == 1

    # Idempotency prefix isolation: key 'cart-1' must NOT collide with 'cart-10'
    c_tok, _ = _register_customer(client, email="csec@test.local")
    o1 = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing["id"], "quantity": 1}],
            "payment_method": "demo_upi",
            "idempotency_key": "cart-10",
        },
    )
    assert o1.status_code == 201
    o2 = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing["id"], "quantity": 1}],
            "payment_method": "demo_upi",
            "idempotency_key": "cart-1",
        },
    )
    assert o2.status_code == 201
    assert o1.get_json()["primary_order"]["id"] != o2.get_json()["primary_order"]["id"]

    # Idempotency wildcard characters must NOT match unrelated orders
    o3 = client.post(
        "/api/orders",
        headers=_auth_header(c_tok),
        json={
            "items": [{"food_listing_id": listing["id"], "quantity": 1}],
            "payment_method": "demo_upi",
            "idempotency_key": "%",
        },
    )
    assert o3.status_code == 201
    assert o3.get_json()["primary_order"]["id"] != o1.get_json()["primary_order"]["id"]

    # Admin cannot reactivate an expired listing
    past = utcnow()
    from models import FoodListing
    from database import db as _db
    with app.app_context():
        expired_listing = _db.session.get(FoodListing, listing["id"])
        expired_listing.pickup_end = past - timedelta(hours=1)
        expired_listing.consume_by = past - timedelta(minutes=30)
        expired_listing.status = "paused"
        _db.session.commit()
    reactivate = client.put(
        f"/api/admin/listings/{listing['id']}/status",
        headers=_auth_header(a_tok),
        json={"status": "active"},
    )
    assert reactivate.status_code == 400
    # And category active_count drops to 0 now that listing is expired/paused
    cats_after = client.get("/api/categories").get_json()["categories"]
    bakery_after = next(c for c in cats_after if c["slug"] == "bakery-pastries")
    assert bakery_after["active_count"] == 0


def test_bootstrap_initial_admin_safety(app, client, monkeypatch):
    from app import _bootstrap_initial_admin
    from database import db as _db
    from models import User

    with app.app_context():
        # Fixture already has 1 admin; bootstrap must NOT create a second admin.
        monkeypatch.setenv("BOOTSTRAP_ADMIN_EMAIL", "second-admin@test.local")
        monkeypatch.setenv("BOOTSTRAP_ADMIN_PASSWORD", "StrongPass123")
        _bootstrap_initial_admin()
        assert User.query.filter_by(role="admin").count() == 1

        # Remove existing admin and confirm bootstrap creates first admin once.
        existing = User.query.filter_by(role="admin").first()
        _db.session.delete(existing)
        _db.session.commit()
        assert User.query.filter_by(role="admin").count() == 0

        # Non-admin email must NOT be escalated.
        cust = User(full_name="Cust", email="cust-existing@test.local", role="customer", is_active=True)
        cust.set_password("StrongPass123")
        _db.session.add(cust)
        _db.session.commit()
        monkeypatch.setenv("BOOTSTRAP_ADMIN_EMAIL", "cust-existing@test.local")
        _bootstrap_initial_admin()
        assert User.query.filter_by(role="admin").count() == 0

        # Valid new email creates the first admin safely.
        monkeypatch.setenv("BOOTSTRAP_ADMIN_EMAIL", "first-admin@test.local")
        monkeypatch.setenv("BOOTSTRAP_ADMIN_NAME", "First Admin")
        _bootstrap_initial_admin()
        admins = User.query.filter_by(role="admin").all()
        assert len(admins) == 1
        assert admins[0].email == "first-admin@test.local"
        assert admins[0].check_password("StrongPass123")

    # Verify admin login and all 6 admin dashboard sections
    tok = _login(client, "first-admin@test.local", "StrongPass123")
    headers = _auth_header(tok)
    for ep, expected_key in [
        ("/api/admin/stats", "total_customers"),
        ("/api/admin/customers", "customers"),
        ("/api/admin/restaurants", "restaurants"),
        ("/api/admin/listings", "listings"),
        ("/api/admin/orders", "orders"),
        ("/api/admin/messages", "messages"),
    ]:
        r = client.get(ep, headers=headers)
        assert r.status_code == 200, f"{ep} -> {r.status_code}"
        assert expected_key in r.get_json()
