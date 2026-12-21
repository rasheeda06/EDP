"""User model supporting customer, restaurant, and admin roles."""

from datetime import datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash

from database import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    phone = db.Column(db.String(25), nullable=True)
    address = db.Column(db.String(300), nullable=True)
    role = db.Column(
        db.String(20),
        db.CheckConstraint("role IN ('customer', 'restaurant', 'admin')", name="ck_users_role"),
        nullable=False,
        default="customer",
        index=True,
    )
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    is_sample = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    restaurant = db.relationship(
        "Restaurant", back_populates="owner", uselist=False, cascade="all, delete-orphan"
    )
    orders = db.relationship(
        "Order", back_populates="customer", lazy="dynamic", foreign_keys="Order.customer_id"
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self, include_restaurant: bool = False) -> dict:
        data = {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone or "",
            "address": self.address or "",
            "role": self.role,
            "is_active": self.is_active,
            "is_sample": self.is_sample,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updated_at": self.updated_at.isoformat() + "Z" if self.updated_at else None,
        }
        if include_restaurant and self.restaurant:
            data["restaurant"] = self.restaurant.to_dict()
        return data
