"""Dashboard analytics and sustainability impact calculations."""

from collections import defaultdict
from datetime import timedelta

from models import FoodListing, Order, Restaurant, User
from models.user import utcnow

# Conservative educational estimate for food waste avoided (illustrative for EDP demo):
# ~2.5 kg CO2e avoided per 1 kg of edible surplus food rescued from landfill.
CO2_PER_KG_FOOD_SAVED = 2.5


def get_public_impact_stats() -> dict:
    completed_orders = Order.query.filter(Order.status == "completed").all()
    all_valid_orders = Order.query.filter(
        Order.status.in_(["pending", "confirmed", "ready_for_pickup", "completed"])
    ).all()
    now = utcnow()
    active_listings_count = FoodListing.query.filter(
        FoodListing.status == "active",
        FoodListing.quantity_available > 0,
        FoodListing.pickup_end > now,
        FoodListing.consume_by > now,
    ).count()

    food_saved_kg = round(sum(o.estimated_food_saved_kg for o in completed_orders), 1)
    customer_savings = round(sum(o.total_savings for o in all_valid_orders), 2)
    meals_rescued = sum(sum(i.quantity for i in o.items) for o in completed_orders)

    return {
        "meals_rescued": meals_rescued,
        "food_saved_kg": food_saved_kg,
        "co2_avoided_kg": round(food_saved_kg * CO2_PER_KG_FOOD_SAVED, 1),
        "customer_savings_inr": customer_savings,
        "partner_restaurants": Restaurant.query.filter_by(is_active=True).count(),
        "active_listings": active_listings_count,
        "happy_customers": User.query.filter_by(role="customer", is_active=True).count(),
    }


def _build_daily_series(orders, days: int = 7) -> list:
    today = utcnow().date()
    buckets = {}
    for offset in range(days - 1, -1, -1):
        day = today - timedelta(days=offset)
        buckets[day.isoformat()] = {
            "date": day.isoformat(),
            "label": day.strftime("%d %b"),
            "orders": 0,
            "revenue": 0.0,
            "food_saved_kg": 0.0,
        }

    for order in orders:
        if order.status in ("cancelled", "rejected"):
            continue
        key = order.created_at.date().isoformat()
        if key in buckets:
            buckets[key]["orders"] += 1
            buckets[key]["revenue"] = round(buckets[key]["revenue"] + order.total_amount, 2)
            buckets[key]["food_saved_kg"] = round(
                buckets[key]["food_saved_kg"] + order.estimated_food_saved_kg, 2
            )

    return list(buckets.values())


def _build_status_breakdown(orders) -> list:
    counts = defaultdict(int)
    for o in orders:
        counts[o.status] += 1
    labels = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("ready_for_pickup", "Ready"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
        ("rejected", "Rejected"),
    ]
    return [{"status": key, "label": label, "count": counts[key]} for key, label in labels]


def get_restaurant_stats(restaurant_id: int) -> dict:
    now = utcnow()
    listings = FoodListing.query.filter_by(restaurant_id=restaurant_id).all()
    orders = Order.query.filter_by(restaurant_id=restaurant_id).all()

    completed = [o for o in orders if o.status == "completed"]
    active_orders = [
        o for o in orders if o.status in ("pending", "confirmed", "ready_for_pickup")
    ]
    revenue = round(sum(o.total_amount for o in completed), 2)
    pending_revenue = round(sum(o.total_amount for o in active_orders), 2)
    food_saved_kg = round(sum(o.estimated_food_saved_kg for o in completed), 2)
    items_rescued = sum(sum(i.quantity for i in o.items) for o in completed)
    active_listings = sum(
        1
        for l in listings
        if l.status == "active"
        and l.quantity_available > 0
        and l.pickup_end > now
        and l.consume_by > now
    )

    return {
        "total_listings": len(listings),
        "active_listings": active_listings,
        "sold_out_listings": sum(1 for l in listings if l.effective_status == "sold_out"),
        "total_orders": len(orders),
        "pending_orders": sum(1 for o in orders if o.status == "pending"),
        "completed_orders": len(completed),
        "total_revenue": revenue,
        "active_order_value": pending_revenue,
        "items_rescued": items_rescued,
        "food_saved_kg": food_saved_kg,
        "co2_avoided_kg": round(food_saved_kg * CO2_PER_KG_FOOD_SAVED, 2),
        "daily_trend": _build_daily_series(orders, days=7),
        "status_breakdown": _build_status_breakdown(orders),
    }


def get_admin_stats() -> dict:
    now = utcnow()
    customers_count = User.query.filter_by(role="customer").count()
    restaurants_count = Restaurant.query.count()
    listings = FoodListing.query.all()
    orders = Order.query.all()

    completed = [o for o in orders if o.status == "completed"]
    active_listings = sum(
        1
        for l in listings
        if l.status == "active"
        and l.quantity_available > 0
        and l.pickup_end > now
        and l.consume_by > now
    )
    food_saved_kg = round(sum(o.estimated_food_saved_kg for o in completed), 2)
    total_revenue = round(sum(o.total_amount for o in completed), 2)
    total_savings = round(sum(o.total_savings for o in completed), 2)
    items_rescued = sum(sum(i.quantity for i in o.items) for o in completed)

    return {
        "total_customers": customers_count,
        "total_restaurants": restaurants_count,
        "active_restaurants": Restaurant.query.filter_by(is_active=True).count(),
        "total_listings": len(listings),
        "active_listings": active_listings,
        "total_orders": len(orders),
        "completed_orders": len(completed),
        "pending_orders": sum(1 for o in orders if o.status == "pending"),
        "total_revenue": total_revenue,
        "total_customer_savings": total_savings,
        "items_rescued": items_rescued,
        "food_saved_kg": food_saved_kg,
        "co2_avoided_kg": round(food_saved_kg * CO2_PER_KG_FOOD_SAVED, 2),
        "daily_trend": _build_daily_series(orders, days=7),
        "status_breakdown": _build_status_breakdown(orders),
    }
