"""Transactional order placement, cancellation, and status updates."""

import random
import secrets
from collections import defaultdict
from datetime import datetime
from typing import Dict, List, Optional, Tuple

from flask import current_app
from sqlalchemy import case, or_, update

from database import db
from models import FoodListing, Order, OrderItem, User
from models.user import utcnow

# Allowed status transitions per actor role.
RESTAURANT_TRANSITIONS = {
    "pending": {"confirmed", "rejected"},
    "confirmed": {"ready_for_pickup", "completed", "rejected"},
    "ready_for_pickup": {"completed"},
    "completed": set(),
    "cancelled": set(),
    "rejected": set(),
}

ALLOWED_PAYMENT_METHODS = {"demo_upi", "demo_card", "pay_at_pickup"}


def _generate_order_number() -> str:
    stamp = utcnow().strftime("%Y%m%d")
    suffix = secrets.token_hex(2).upper()
    return f"SS-{stamp}-{suffix}"


def _generate_pickup_code() -> str:
    return f"{random.randint(1000, 9999)}"


def _unique_order_number() -> str:
    for _ in range(10):
        candidate = _generate_order_number()
        if not Order.query.filter_by(order_number=candidate).first():
            return candidate
    return f"SS-{secrets.token_hex(5).upper()}"


def place_orders_transaction(
    customer: User,
    items_payload: List[dict],
    payment_method: str = "demo_upi",
    notes: str = "",
    idempotency_key: Optional[str] = None,
) -> Tuple[Optional[List[Order]], Optional[str], int]:
    """
    Place one or more orders (split cleanly per restaurant) inside a single
    atomic DB transaction with conditional stock updates to prevent overselling.
    """
    if not items_payload or not isinstance(items_payload, list):
        return None, "Your cart is empty. Add at least one item to place an order.", 400

    if payment_method not in ALLOWED_PAYMENT_METHODS:
        return None, "Invalid demo payment method selected.", 400

    # Aggregate duplicate listing IDs in the submitted cart payload.
    qty_by_listing: Dict[int, int] = defaultdict(int)
    for entry in items_payload:
        if not isinstance(entry, dict):
            return None, "Invalid cart item format.", 400
        listing_id = entry.get("food_listing_id")
        qty = entry.get("quantity")
        try:
            listing_id = int(listing_id)
            qty = int(qty)
        except (TypeError, ValueError):
            return None, "Each cart item must have a valid listing ID and whole quantity.", 400
        if qty <= 0 or qty > 50:
            return None, "Item quantity must be between 1 and 50.", 400
        qty_by_listing[listing_id] += qty

    # Prevent duplicate order submission using client-provided idempotency key.
    clean_key = (idempotency_key or "").strip()[:80] or None
    if clean_key:
        existing = (
            Order.query.filter_by(customer_id=customer.id)
            .filter(
                or_(
                    Order.idempotency_key == clean_key,
                    Order.idempotency_key.startswith(f"{clean_key}:", autoescape=True),
                )
            )
            .order_by(Order.id.asc())
            .all()
        )
        if existing:
            return existing, None, 200

    now = utcnow()
    created_orders: List[Order] = []

    try:
        listings = FoodListing.query.filter(
            FoodListing.id.in_(list(qty_by_listing.keys()))
        ).all()
        listings_map = {listing.id: listing for listing in listings}

        # Validate every requested item before making any mutations.
        for listing_id, qty in qty_by_listing.items():
            listing = listings_map.get(listing_id)
            if not listing:
                return None, f"Food item #{listing_id} no longer exists.", 404
            if not listing.restaurant or not listing.restaurant.is_active:
                return None, f"'{listing.name}' is currently unavailable because the restaurant is inactive.", 400
            if listing.status == "paused":
                return None, f"'{listing.name}' has been paused by the restaurant.", 400
            if listing.pickup_end <= now or listing.consume_by <= now:
                return None, f"'{listing.name}' has passed its safe pickup deadline and cannot be ordered.", 400
            if listing.status != "active" or listing.quantity_available < qty:
                return (
                    None,
                    f"Only {listing.quantity_available} left for '{listing.name}'. Please update your cart.",
                    409,
                )

        # Group items by restaurant so each restaurant manages its own orders independently.
        grouped: Dict[int, List[Tuple[FoodListing, int]]] = defaultdict(list)
        for listing_id, qty in qty_by_listing.items():
            listing = listings_map[listing_id]
            grouped[listing.restaurant_id].append((listing, qty))

        payment_status = "pay_at_pickup" if payment_method == "pay_at_pickup" else "demo_paid"

        for idx, (restaurant_id, group_items) in enumerate(grouped.items()):
            total_original = 0.0
            total_discounted = 0.0
            total_weight = 0.0
            order_items: List[OrderItem] = []

            for listing, qty in group_items:
                # Atomic conditional decrement prevents race conditions / overselling.
                stmt = (
                    update(FoodListing)
                    .where(
                        FoodListing.id == listing.id,
                        FoodListing.status == "active",
                        FoodListing.quantity_available >= qty,
                    )
                    .values(
                        quantity_available=FoodListing.quantity_available - qty,
                        status=case(
                            (FoodListing.quantity_available - qty <= 0, "sold_out"),
                            else_=FoodListing.status,
                        ),
                        updated_at=now,
                    )
                )
                res = db.session.execute(stmt)
                if res.rowcount != 1:
                    db.session.rollback()
                    return (
                        None,
                        f"Insufficient stock for '{listing.name}'. Please refresh and try again.",
                        409,
                    )

                line_original = round(listing.original_price * qty, 2)
                line_total = round(listing.discounted_price * qty, 2)
                line_savings = round(line_original - line_total, 2)

                total_original += line_original
                total_discounted += line_total
                total_weight += listing.estimated_weight_kg * qty

                order_items.append(
                    OrderItem(
                        food_listing_id=listing.id,
                        item_name=listing.name,
                        unit_label=listing.unit_label,
                        image_url=listing.image_url,
                        quantity=qty,
                        unit_original_price=listing.original_price,
                        unit_discounted_price=listing.discounted_price,
                        line_total=line_total,
                        line_savings=line_savings,
                        pickup_end_snapshot=listing.pickup_end,
                        consume_by_snapshot=listing.consume_by,
                    )
                )

            order_key = f"{clean_key}:{idx}" if clean_key else None
            order = Order(
                order_number=_unique_order_number(),
                customer_id=customer.id,
                restaurant_id=restaurant_id,
                total_original_amount=round(total_original, 2),
                total_amount=round(total_discounted, 2),
                total_savings=round(total_original - total_discounted, 2),
                estimated_food_saved_kg=round(total_weight, 2),
                status="pending",
                payment_method=payment_method,
                payment_status=payment_status,
                pickup_code=_generate_pickup_code(),
                notes=notes[:300] if notes else None,
                idempotency_key=order_key,
            )
            order.items = order_items
            db.session.add(order)
            created_orders.append(order)

        db.session.commit()
        return created_orders, None, 201
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Failed to place order")
        return None, "Could not place order due to a server error. Please try again.", 500


def _restore_order_inventory(order: Order) -> None:
    """Restore food listing quantities when an order is cancelled or rejected."""
    now = utcnow()
    for item in order.items:
        if not item.food_listing_id:
            continue
        listing = db.session.get(FoodListing, item.food_listing_id)
        if not listing:
            continue
        listing.quantity_available += item.quantity
        if listing.status == "sold_out" and listing.pickup_end > now and listing.consume_by > now:
            listing.status = "active"
        listing.updated_at = now


def cancel_order_by_customer(
    order: Order, reason: str = ""
) -> Tuple[Optional[Order], Optional[str], int]:
    if not order.can_customer_cancel:
        return (
            None,
            f"Orders with status '{order.status.replace('_', ' ')}' cannot be cancelled.",
            400,
        )
    try:
        order.status = "cancelled"
        order.cancellation_reason = (reason or "Cancelled by customer")[:250]
        if order.payment_status == "demo_paid":
            order.payment_status = "refunded_demo"
        order.updated_at = utcnow()
        _restore_order_inventory(order)
        db.session.commit()
        return order, None, 200
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Failed to cancel order")
        return None, "Failed to cancel order. Please try again.", 500


def update_order_status_by_restaurant(
    order: Order, new_status: str, reason: str = ""
) -> Tuple[Optional[Order], Optional[str], int]:
    allowed = RESTAURANT_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        return (
            None,
            f"Cannot transition order from '{order.status}' to '{new_status}'.",
            400,
        )
    try:
        order.status = new_status
        if new_status == "rejected":
            order.cancellation_reason = (reason or "Rejected by restaurant")[:250]
            if order.payment_status == "demo_paid":
                order.payment_status = "refunded_demo"
            _restore_order_inventory(order)
        elif new_status == "completed" and order.payment_status == "pay_at_pickup":
            order.payment_status = "demo_paid"
        order.updated_at = utcnow()
        db.session.commit()
        return order, None, 200
    except Exception:
        db.session.rollback()
        current_app.logger.exception("Failed to update order status")
        return None, "Failed to update order status. Please try again.", 500
