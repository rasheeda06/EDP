"""Surplus food listing model with safety and pickup metadata."""

from database import db
from .user import utcnow


class FoodListing(db.Model):
    __tablename__ = "food_listings"
    __table_args__ = (
        db.CheckConstraint("original_price > 0", name="ck_food_original_price_pos"),
        db.CheckConstraint("discounted_price > 0", name="ck_food_discounted_price_pos"),
        db.CheckConstraint("discounted_price < original_price", name="ck_food_discount_lt_original"),
        db.CheckConstraint("quantity_available >= 0", name="ck_food_qty_non_neg"),
        db.CheckConstraint(
            "status IN ('active', 'sold_out', 'expired', 'paused')", name="ck_food_status"
        ),
        db.CheckConstraint(
            "dietary_type IN ('veg', 'non-veg', 'vegan', 'egg')", name="ck_food_dietary"
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    restaurant_id = db.Column(
        db.Integer, db.ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id = db.Column(
        db.Integer, db.ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    name = db.Column(db.String(160), nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    ingredients = db.Column(db.Text, nullable=False)
    allergens = db.Column(db.String(250), nullable=False, default="None declared")
    storage_instructions = db.Column(
        db.String(250), nullable=True, default="Refrigerate promptly after pickup."
    )
    dietary_type = db.Column(db.String(20), nullable=False, default="veg")
    original_price = db.Column(db.Float, nullable=False)
    discounted_price = db.Column(db.Float, nullable=False)
    quantity_available = db.Column(db.Integer, nullable=False, default=1)
    initial_quantity = db.Column(db.Integer, nullable=False, default=1)
    unit_label = db.Column(db.String(40), nullable=False, default="box")
    estimated_weight_kg = db.Column(db.Float, nullable=False, default=0.5)
    pickup_start = db.Column(db.DateTime, nullable=False)
    pickup_end = db.Column(db.DateTime, nullable=False)
    consume_by = db.Column(db.DateTime, nullable=False)
    image_url = db.Column(db.String(300), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="active", index=True)
    is_featured = db.Column(db.Boolean, nullable=False, default=False)
    is_sample = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    restaurant = db.relationship("Restaurant", back_populates="listings")
    category = db.relationship("Category", back_populates="listings")
    order_items = db.relationship("OrderItem", back_populates="food_listing")

    @property
    def savings_amount(self) -> float:
        return round(max(0.0, self.original_price - self.discounted_price), 2)

    @property
    def discount_percent(self) -> int:
        if self.original_price <= 0:
            return 0
        return int(round(((self.original_price - self.discounted_price) / self.original_price) * 100))

    @property
    def is_expired(self) -> bool:
        now = utcnow()
        return self.pickup_end <= now or self.consume_by <= now

    @property
    def effective_status(self) -> str:
        if self.status == "paused":
            return "paused"
        if self.is_expired:
            return "expired"
        if self.quantity_available <= 0 or self.status == "sold_out":
            return "sold_out"
        return "active"

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "restaurant_id": self.restaurant_id,
            "restaurant_name": self.restaurant.name if self.restaurant else "",
            "restaurant_area": self.restaurant.area if self.restaurant else "",
            "restaurant_address": self.restaurant.address if self.restaurant else "",
            "restaurant_phone": self.restaurant.phone if self.restaurant else "",
            "restaurant_pickup_notes": self.restaurant.pickup_notes if self.restaurant else "",
            "category_id": self.category_id,
            "category_name": self.category.name if self.category else "",
            "category_slug": self.category.slug if self.category else "",
            "name": self.name,
            "description": self.description,
            "ingredients": self.ingredients,
            "allergens": self.allergens,
            "storage_instructions": self.storage_instructions or "",
            "dietary_type": self.dietary_type,
            "original_price": round(self.original_price, 2),
            "discounted_price": round(self.discounted_price, 2),
            "savings_amount": self.savings_amount,
            "discount_percent": self.discount_percent,
            "quantity_available": self.quantity_available,
            "initial_quantity": self.initial_quantity,
            "unit_label": self.unit_label,
            "estimated_weight_kg": round(self.estimated_weight_kg, 2),
            "pickup_start": self.pickup_start.isoformat() + "Z" if self.pickup_start else None,
            "pickup_end": self.pickup_end.isoformat() + "Z" if self.pickup_end else None,
            "consume_by": self.consume_by.isoformat() + "Z" if self.consume_by else None,
            "image_url": self.image_url or "",
            "status": self.status,
            "effective_status": self.effective_status,
            "is_available": self.effective_status == "active",
            "is_featured": self.is_featured,
            "is_sample": self.is_sample,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
            "updated_at": self.updated_at.isoformat() + "Z" if self.updated_at else None,
        }
