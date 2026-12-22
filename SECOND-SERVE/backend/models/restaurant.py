"""Restaurant partner model."""

from database import db
from .user import utcnow


class Restaurant(db.Model):
    __tablename__ = "restaurants"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    name = db.Column(db.String(150), nullable=False, index=True)
    description = db.Column(db.Text, nullable=True)
    address = db.Column(db.String(300), nullable=False)
    area = db.Column(db.String(100), nullable=False, default="Bengaluru")
    city = db.Column(db.String(80), nullable=False, default="Bengaluru")
    phone = db.Column(db.String(25), nullable=True)
    cuisine_type = db.Column(db.String(100), nullable=True)
    pickup_notes = db.Column(db.String(300), nullable=True)
    logo_url = db.Column(db.String(300), nullable=True)
    is_verified = db.Column(db.Boolean, nullable=False, default=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    is_sample = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    owner = db.relationship("User", back_populates="restaurant")
    listings = db.relationship(
        "FoodListing", back_populates="restaurant", cascade="all, delete-orphan", lazy="dynamic"
    )
    orders = db.relationship(
        "Order", back_populates="restaurant", lazy="dynamic", foreign_keys="Order.restaurant_id"
    )

    def to_dict(self, include_stats: bool = False) -> dict:
        data = {
            "id": self.id,
            "owner_id": self.owner_id,
            "name": self.name,
            "description": self.description or "",
            "address": self.address,
            "area": self.area,
            "city": self.city,
            "phone": self.phone or "",
            "cuisine_type": self.cuisine_type or "",
            "pickup_notes": self.pickup_notes or "",
            "logo_url": self.logo_url or "",
            "is_verified": self.is_verified,
            "is_active": self.is_active,
            "is_sample": self.is_sample,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updated_at": self.updated_at.isoformat() + "Z" if self.updated_at else None,
        }
        if include_stats:
            from .food_listing import FoodListing

            now = utcnow()
            data["active_listings_count"] = self.listings.filter(
                FoodListing.status == "active",
                FoodListing.quantity_available > 0,
                FoodListing.pickup_end > now,
                FoodListing.consume_by > now,
            ).count()
            data["total_listings_count"] = self.listings.count()
            data["total_orders_count"] = self.orders.count()
        return data
