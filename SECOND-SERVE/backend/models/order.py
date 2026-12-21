"""Order model tracking customer pickups and simulated demo payments."""

from database import db
from .user import utcnow


class Order(db.Model):
    __tablename__ = "orders"
    __table_args__ = (
        db.CheckConstraint(
            "status IN ('pending', 'confirmed', 'ready_for_pickup', 'completed', 'cancelled', 'rejected')",
            name="ck_orders_status",
        ),
        db.CheckConstraint(
            "payment_method IN ('demo_upi', 'demo_card', 'pay_at_pickup')",
            name="ck_orders_payment_method",
        ),
        db.CheckConstraint(
            "payment_status IN ('demo_paid', 'pay_at_pickup', 'refunded_demo')",
            name="ck_orders_payment_status",
        ),
        db.UniqueConstraint("customer_id", "idempotency_key", name="uq_order_customer_idempotency"),
    )

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(40), unique=True, nullable=False, index=True)
    customer_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    restaurant_id = db.Column(
        db.Integer, db.ForeignKey("restaurants.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    total_original_amount = db.Column(db.Float, nullable=False, default=0.0)
    total_amount = db.Column(db.Float, nullable=False, default=0.0)
    total_savings = db.Column(db.Float, nullable=False, default=0.0)
    estimated_food_saved_kg = db.Column(db.Float, nullable=False, default=0.0)
    status = db.Column(db.String(25), nullable=False, default="pending", index=True)
    payment_method = db.Column(db.String(25), nullable=False, default="demo_upi")
    payment_status = db.Column(db.String(25), nullable=False, default="demo_paid")
    pickup_code = db.Column(db.String(10), nullable=False)
    notes = db.Column(db.String(300), nullable=True)
    cancellation_reason = db.Column(db.String(250), nullable=True)
    idempotency_key = db.Column(db.String(100), nullable=True)
    is_sample = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    customer = db.relationship("User", back_populates="orders", foreign_keys=[customer_id])
    restaurant = db.relationship("Restaurant", back_populates="orders", foreign_keys=[restaurant_id])
    items = db.relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan", lazy="selectin"
    )

    @property
    def can_customer_cancel(self) -> bool:
        return self.status in ("pending", "confirmed")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "order_number": self.order_number,
            "customer_id": self.customer_id,
            "customer_name": self.customer.full_name if self.customer else "",
            "customer_email": self.customer.email if self.customer else "",
            "customer_phone": self.customer.phone if self.customer else "",
            "restaurant_id": self.restaurant_id,
            "restaurant_name": self.restaurant.name if self.restaurant else "",
            "restaurant_address": self.restaurant.address if self.restaurant else "",
            "restaurant_area": self.restaurant.area if self.restaurant else "",
            "restaurant_phone": self.restaurant.phone if self.restaurant else "",
            "restaurant_pickup_notes": self.restaurant.pickup_notes if self.restaurant else "",
            "total_original_amount": round(self.total_original_amount, 2),
            "total_amount": round(self.total_amount, 2),
            "total_savings": round(self.total_savings, 2),
            "estimated_food_saved_kg": round(self.estimated_food_saved_kg, 2),
            "status": self.status,
            "payment_method": self.payment_method,
            "payment_status": self.payment_status,
            "is_demo_payment": True,
            "pickup_code": self.pickup_code,
            "notes": self.notes or "",
            "cancellation_reason": self.cancellation_reason or "",
            "can_cancel": self.can_customer_cancel,
            "items_count": sum(item.quantity for item in self.items),
            "items": [item.to_dict() for item in self.items],
            "is_sample": self.is_sample,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updated_at": self.updated_at.isoformat() + "Z" if self.updated_at else None,
        }
