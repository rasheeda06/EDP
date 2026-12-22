"""Food category model."""

from database import db
from .user import utcnow


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    slug = db.Column(db.String(80), unique=True, nullable=False, index=True)
    description = db.Column(db.String(250), nullable=True)
    icon = db.Column(db.String(40), nullable=True, default="utensils")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    listings = db.relationship("FoodListing", back_populates="category", lazy="dynamic")

    def to_dict(self, include_count: bool = False) -> dict:
        data = {
            "id": self.id,
            "name": self.name,
            "slug": self.slug,
            "description": self.description or "",
            "icon": self.icon or "utensils",
        }
        if include_count:
            from .food_listing import FoodListing
            from .restaurant import Restaurant

            now = utcnow()
            data["active_count"] = (
                self.listings.join(Restaurant, FoodListing.restaurant_id == Restaurant.id)
                .filter(
                    Restaurant.is_active.is_(True),
                    FoodListing.status == "active",
                    FoodListing.quantity_available > 0,
                    FoodListing.pickup_end > now,
                    FoodListing.consume_by > now,
                )
                .count()
            )
        return data
