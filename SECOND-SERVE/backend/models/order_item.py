"""Order item snapshot model."""

from database import db


class OrderItem(db.Model):
    __tablename__ = "order_items"
    __table_args__ = (
        db.CheckConstraint("quantity > 0", name="ck_order_item_qty_pos"),
    )

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(
        db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    food_listing_id = db.Column(
        db.Integer, db.ForeignKey("food_listings.id", ondelete="SET NULL"), nullable=True
    )
    item_name = db.Column(db.String(160), nullable=False)
    unit_label = db.Column(db.String(40), nullable=False, default="box")
    image_url = db.Column(db.String(300), nullable=True)
    quantity = db.Column(db.Integer, nullable=False)
    unit_original_price = db.Column(db.Float, nullable=False)
    unit_discounted_price = db.Column(db.Float, nullable=False)
    line_total = db.Column(db.Float, nullable=False)
    line_savings = db.Column(db.Float, nullable=False)
    pickup_end_snapshot = db.Column(db.DateTime, nullable=True)
    consume_by_snapshot = db.Column(db.DateTime, nullable=True)

    order = db.relationship("Order", back_populates="items")
    food_listing = db.relationship("FoodListing", back_populates="order_items")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "order_id": self.order_id,
            "food_listing_id": self.food_listing_id,
            "item_name": self.item_name,
            "unit_label": self.unit_label,
            "image_url": self.image_url or "",
            "quantity": self.quantity,
            "unit_original_price": round(self.unit_original_price, 2),
            "unit_discounted_price": round(self.unit_discounted_price, 2),
            "line_total": round(self.line_total, 2),
            "line_savings": round(self.line_savings, 2),
            "pickup_end_snapshot": (
                self.pickup_end_snapshot.isoformat() + "Z" if self.pickup_end_snapshot else None
            ),
            "consume_by_snapshot": (
                self.consume_by_snapshot.isoformat() + "Z" if self.consume_by_snapshot else None
            ),
        }
