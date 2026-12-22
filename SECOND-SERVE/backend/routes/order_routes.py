"""Customer order endpoints."""

from flask import Blueprint, g, jsonify, request

from database import db
from models import Order
from services.order_service import cancel_order_by_customer, place_orders_transaction
from utils.decorators import role_required
from utils.validators import clean_str

order_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@order_bp.post("")
@role_required("customer")
def create_order():
    data = request.get_json(silent=True) or {}
    items = data.get("items", [])
    payment_method = clean_str(data.get("payment_method", "demo_upi"), 25)
    notes = clean_str(data.get("notes", ""), 300)
    idempotency_key = clean_str(data.get("idempotency_key", ""), 80) or None

    orders, err, status_code = place_orders_transaction(
        customer=g.current_user,
        items_payload=items,
        payment_method=payment_method,
        notes=notes,
        idempotency_key=idempotency_key,
    )
    if err:
        return jsonify({"error": err}), status_code

    return (
        jsonify(
            {
                "message": "Order placed successfully (Demo Payment — No real money charged).",
                "orders": [o.to_dict() for o in orders],
                "primary_order": orders[0].to_dict() if orders else None,
            }
        ),
        status_code,
    )


@order_bp.get("/my")
@role_required("customer")
def list_my_orders():
    status = request.args.get("status", "").strip()
    query = Order.query.filter_by(customer_id=g.current_user.id)
    if status and status != "all":
        query = query.filter_by(status=status)
    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]})


@order_bp.get("/<int:order_id>")
@role_required("customer", "admin")
def get_order_detail(order_id: int):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    if g.current_user.role == "customer" and order.customer_id != g.current_user.id:
        return jsonify({"error": "You do not have permission to view this order."}), 403
    return jsonify({"order": order.to_dict()})


@order_bp.post("/<int:order_id>/cancel")
@role_required("customer")
def cancel_order(order_id: int):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    if order.customer_id != g.current_user.id:
        return jsonify({"error": "You do not have permission to cancel this order."}), 403

    data = request.get_json(silent=True) or {}
    reason = clean_str(data.get("reason", "Cancelled by customer"), 250)
    updated, err, status_code = cancel_order_by_customer(order, reason=reason)
    if err:
        return jsonify({"error": err}), status_code

    return jsonify(
        {
            "message": "Order cancelled and available quantity restored.",
            "order": updated.to_dict(),
        }
    )
