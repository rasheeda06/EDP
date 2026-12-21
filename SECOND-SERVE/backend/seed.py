"""
Idempotent database seed script with clearly labelled fictional Bengaluru sample data
for the SECOND SERVE college EDP demonstration by Rasheeda and Ramya.

Passwords are read from environment variables (see backend/.env.example).
Usage:
    python seed.py
"""

import os
import sys
from datetime import timedelta

from app import create_app
from database import db
from models import Category, ContactMessage, FoodListing, Order, OrderItem, Restaurant, User
from models.user import utcnow

DEMO_CUSTOMER_PASSWORD = os.environ.get("DEMO_CUSTOMER_PASSWORD", "").strip()
DEMO_RESTAURANT_PASSWORD = os.environ.get("DEMO_RESTAURANT_PASSWORD", "").strip()
DEMO_ADMIN_EMAIL = os.environ.get("DEMO_ADMIN_EMAIL", "admin@secondserve.demo").strip().lower()
DEMO_ADMIN_PASSWORD = os.environ.get("DEMO_ADMIN_PASSWORD", "").strip()


def _require_env_passwords():
    missing = []
    if not DEMO_CUSTOMER_PASSWORD:
        missing.append("DEMO_CUSTOMER_PASSWORD")
    if not DEMO_RESTAURANT_PASSWORD:
        missing.append("DEMO_RESTAURANT_PASSWORD")
    if not DEMO_ADMIN_PASSWORD:
        missing.append("DEMO_ADMIN_PASSWORD")
    if missing:
        print(
            "Missing required environment variables in backend/.env: "
            + ", ".join(missing)
        )
        print("Copy backend/.env.example to backend/.env and set demo passwords first.")
        sys.exit(1)


def seed_categories():
    category_defs = [
        ("Bakery & Pastries", "bakery-pastries", "Fresh breads, croissants, buns and rolls from local bakeries.", "croissant"),
        ("Meals & Thalis", "meals-thalis", "Hearty lunch and dinner boxes prepared fresh the same day.", "utensils"),
        ("Café & Sandwiches", "cafe-sandwiches", "Artisan sandwiches, paninis, focaccia and café bites.", "coffee"),
        ("Desserts & Sweets", "desserts-sweets", "Brownies, cakes, tarts and mithai packed safely for pickup.", "cake"),
        ("Healthy Bowls", "healthy-bowls", "Nutritious salads, grain bowls and millet meals.", "salad"),
        ("Snacks & Savouries", "snacks-savouries", "Puffs, samosas, quiches and evening tea-time savouries.", "flame"),
        ("Surprise Bags", "surprise-bags", "Curated chef-selected surplus bags with great value.", "gift"),
    ]
    cat_map = {}
    for name, slug, desc, icon in category_defs:
        cat = Category.query.filter_by(slug=slug).first()
        if not cat:
            cat = Category(name=name, slug=slug, description=desc, icon=icon)
            db.session.add(cat)
            db.session.flush()
        cat_map[slug] = cat
    return cat_map


def seed_admin():
    admin = User.query.filter_by(email=DEMO_ADMIN_EMAIL).first()
    if not admin:
        admin = User(
            full_name="EDP Admin (Sample)",
            email=DEMO_ADMIN_EMAIL,
            phone="+91 80 4000 0001",
            address="Second Serve Campus Desk, Bengaluru",
            role="admin",
            is_active=True,
            is_sample=True,
        )
        admin.set_password(DEMO_ADMIN_PASSWORD)
        db.session.add(admin)
        db.session.flush()
    return admin


def seed_customers():
    customers_data = [
        ("Ananya Rao (Sample)", "customer@secondserve.demo", "+91 98450 11223", "Indiranagar, Bengaluru"),
        ("Karthik Nair (Sample)", "karthik.demo@secondserve.demo", "+91 98450 22334", "Koramangala 5th Block, Bengaluru"),
        ("Meera Krishnan (Sample)", "meera.demo@secondserve.demo", "+91 98450 33445", "Jayanagar 4th Block, Bengaluru"),
        ("Rohan Kulkarni (Sample)", "rohan.demo@secondserve.demo", "+91 98450 44556", "HSR Layout Sector 1, Bengaluru"),
    ]
    customers = []
    for full_name, email, phone, address in customers_data:
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(
                full_name=full_name,
                email=email,
                phone=phone,
                address=address,
                role="customer",
                is_active=True,
                is_sample=True,
            )
            user.set_password(DEMO_CUSTOMER_PASSWORD)
            db.session.add(user)
            db.session.flush()
        customers.append(user)
    return customers


def seed_restaurants():
    # All restaurants below are FICTIONAL Bengaluru demo partners.
    restaurant_defs = [
        {
            "owner_name": "Kavya Shetty (Sample)",
            "email": "bakery@secondserve.demo",
            "phone": "+91 80 4123 1101",
            "name": "Koramangala Crumb Bakery",
            "description": "Fictional neighbourhood artisan bakery specialising in small-batch sourdough, croissants, and evening pastry boxes.",
            "address": "No. 42, 80 Feet Road, Koramangala 4th Block, Bengaluru 560034",
            "area": "Koramangala",
            "cuisine_type": "Bakery & Patisserie",
            "pickup_notes": "Show your pickup code at the side takeaway counter near the bread rack.",
        },
        {
            "owner_name": "Suresh Gowda (Sample)",
            "email": "spicebowl@secondserve.demo",
            "phone": "+91 80 4123 1102",
            "name": "Indiranagar Spice Bowl",
            "description": "Fictional contemporary Indian kitchen offering wholesome lunch thalis, pulao combos, and freshly baked breads.",
            "address": "No. 18, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
            "area": "Indiranagar",
            "cuisine_type": "Indian Meals & Thalis",
            "pickup_notes": "Collect from the Express Pickup window beside the reception desk.",
        },
        {
            "owner_name": "Priya Menon (Sample)",
            "email": "greentiffin@secondserve.demo",
            "phone": "+91 80 4123 1103",
            "name": "Jayanagar Green Tiffin",
            "description": "Fictional health-focused kitchen crafting millet Buddha bowls, roasted veggie salads, and plant-forward tiffins.",
            "address": "No. 9, 11th Main Road, Jayanagar 3rd Block, Bengaluru 560011",
            "area": "Jayanagar",
            "cuisine_type": "Healthy Bowls & Vegan",
            "pickup_notes": "Enter via the green awning door; ask for Second Serve pickup.",
        },
        {
            "owner_name": "Vikram Deshmukh (Sample)",
            "email": "roastbrew@secondserve.demo",
            "phone": "+91 80 4123 1104",
            "name": "MG Road Roast & Brew",
            "description": "Fictional specialty café serving toasted focaccia sandwiches, artisanal desserts, and evening café surprise bags.",
            "address": "No. 71, Church Street Off MG Road, Bengaluru 560001",
            "area": "MG Road",
            "cuisine_type": "Café & Desserts",
            "pickup_notes": "Pickup available directly at the pastry display counter.",
        },
        {
            "owner_name": "Divya Hegde (Sample)",
            "email": "courtyard@secondserve.demo",
            "phone": "+91 80 4123 1105",
            "name": "HSR Courtyard Kitchen",
            "description": "Fictional casual bistro offering fresh wraps, savoury bakes, and evening snack platters made daily.",
            "address": "No. 114, 27th Main Road, HSR Layout Sector 2, Bengaluru 560102",
            "area": "HSR Layout",
            "cuisine_type": "Bistro & Savouries",
            "pickup_notes": "Please bring a reusable carry bag if convenient; collect at Counter B.",
        },
    ]

    rest_map = {}
    for entry in restaurant_defs:
        owner = User.query.filter_by(email=entry["email"]).first()
        if not owner:
            owner = User(
                full_name=entry["owner_name"],
                email=entry["email"],
                phone=entry["phone"],
                address=entry["address"],
                role="restaurant",
                is_active=True,
                is_sample=True,
            )
            owner.set_password(DEMO_RESTAURANT_PASSWORD)
            db.session.add(owner)
            db.session.flush()

        restaurant = Restaurant.query.filter_by(owner_id=owner.id).first()
        if not restaurant:
            restaurant = Restaurant(
                owner_id=owner.id,
                name=entry["name"],
                description=entry["description"],
                address=entry["address"],
                area=entry["area"],
                city="Bengaluru",
                phone=entry["phone"],
                cuisine_type=entry["cuisine_type"],
                pickup_notes=entry["pickup_notes"],
                is_verified=True,
                is_active=True,
                is_sample=True,
            )
            db.session.add(restaurant)
            db.session.flush()
        rest_map[entry["name"]] = restaurant

    return rest_map


def seed_listings(rest_map, cat_map):
    if FoodListing.query.count() > 0:
        return FoodListing.query.all()

    now = utcnow()
    # Pickup windows are deliberately set in the future relative to seed time
    # so every sample listing is live and orderable during the EDP demo.
    defs = [
        {
            "restaurant": "Koramangala Crumb Bakery",
            "category": "bakery-pastries",
            "name": "Artisan Morning Pastry Box",
            "description": "A fresh assortment of 2 butter croissants, 1 glazed cinnamon roll, and 1 chocolate danish baked this morning.",
            "ingredients": "Refined wheat flour, cultured butter, yeast, cane sugar, milk, dark chocolate, cinnamon, sea salt.",
            "allergens": "Gluten (Wheat), Dairy, May contain tree nuts",
            "storage_instructions": "Keep covered in a cool dry place. Best enjoyed lightly warmed in an oven.",
            "dietary_type": "egg",
            "original_price": 420.0,
            "discounted_price": 179.0,
            "quantity": 6,
            "unit_label": "box of 4",
            "weight": 0.48,
            "start_h": 1,
            "end_h": 18,
            "consume_h": 30,
            "image_url": "/api/uploads/bakery_box.jpg",
            "featured": True,
        },
        {
            "restaurant": "Koramangala Crumb Bakery",
            "category": "surprise-bags",
            "name": "Evening Bread & Bun Surprise Bag",
            "description": "Curated kraft bag with 1 mini country sourdough loaf plus 2–3 savoury or sweet artisan buns left unsold before close.",
            "ingredients": "Wheat flour, whole grain rye, sourdough starter, olive oil, herbs, salt.",
            "allergens": "Gluten (Wheat), Sesame seeds",
            "storage_instructions": "Slice and store airtight at room temperature or freeze for up to 5 days.",
            "dietary_type": "veg",
            "original_price": 360.0,
            "discounted_price": 149.0,
            "quantity": 5,
            "unit_label": "bag",
            "weight": 0.65,
            "start_h": 2,
            "end_h": 20,
            "consume_h": 40,
            "image_url": "/api/uploads/surprise_bag.jpg",
            "featured": True,
        },
        {
            "restaurant": "Indiranagar Spice Bowl",
            "category": "meals-thalis",
            "name": "Royal Paneer & Pulao Meal Box",
            "description": "Generous compostable box with fragrant vegetable pulao, dal makhani, paneer tikka masala, garlic naan, mint chutney, and raita.",
            "ingredients": "Basmati rice, paneer, black lentils, cream, tomato puree, seasonal vegetables, ginger, garlic, spices, ghee, wheat flour.",
            "allergens": "Dairy, Gluten (Wheat)",
            "storage_instructions": "Refrigerate promptly after pickup. Reheat thoroughly to steaming hot before consuming.",
            "dietary_type": "veg",
            "original_price": 340.0,
            "discounted_price": 159.0,
            "quantity": 8,
            "unit_label": "meal box",
            "weight": 0.72,
            "start_h": 0,
            "end_h": 14,
            "consume_h": 22,
            "image_url": "/api/uploads/indian_thali.jpg",
            "featured": True,
        },
        {
            "restaurant": "Indiranagar Spice Bowl",
            "category": "meals-thalis",
            "name": "Homestyle Rajma Chawal & Raita Combo",
            "description": "Slow-simmered Kashmiri rajma curry served over steamed sona masoori rice with cucumber raita and roasted papad.",
            "ingredients": "Red kidney beans, rice, tomato, onion, cumin, coriander, curd, cucumber, roasted spices.",
            "allergens": "Dairy (in raita)",
            "storage_instructions": "Keep refrigerated at 4°C or below. Consume within 20 hours of pickup.",
            "dietary_type": "veg",
            "original_price": 240.0,
            "discounted_price": 109.0,
            "quantity": 10,
            "unit_label": "combo box",
            "weight": 0.60,
            "start_h": 1,
            "end_h": 16,
            "consume_h": 24,
            "image_url": "/api/uploads/indian_thali.jpg",
            "featured": False,
        },
        {
            "restaurant": "Jayanagar Green Tiffin",
            "category": "healthy-bowls",
            "name": "Roasted Sweet Potato Millet Bowl",
            "description": "Balanced protein-rich foxtail millet & quinoa bowl topped with roasted sweet potato, avocado, spiced chickpeas, and lemon tahini.",
            "ingredients": "Foxtail millet, quinoa, sweet potato, avocado, chickpeas, purple cabbage, cherry tomatoes, sesame tahini, lemon juice.",
            "allergens": "Sesame",
            "storage_instructions": "Keep chilled. Do not microwave avocado; enjoy cold or lightly warmed base.",
            "dietary_type": "vegan",
            "original_price": 320.0,
            "discounted_price": 149.0,
            "quantity": 7,
            "unit_label": "bowl",
            "weight": 0.45,
            "start_h": 0,
            "end_h": 15,
            "consume_h": 24,
            "image_url": "/api/uploads/healthy_bowl.jpg",
            "featured": True,
        },
        {
            "restaurant": "Jayanagar Green Tiffin",
            "category": "healthy-bowls",
            "name": "High-Protein Chickpea Harvest Salad",
            "description": "Crisp greens, herbed quinoa, toasted pumpkin seeds, roasted bell peppers, and tangy mustard vinaigrette.",
            "ingredients": "Romaine lettuce, chickpeas, quinoa, bell peppers, pumpkin seeds, cucumber, olive oil, mustard, herbs.",
            "allergens": "Mustard",
            "storage_instructions": "Refrigerate immediately after pickup. Keep dressing sealed until serving.",
            "dietary_type": "vegan",
            "original_price": 260.0,
            "discounted_price": 119.0,
            "quantity": 5,
            "unit_label": "bowl",
            "weight": 0.38,
            "start_h": 1,
            "end_h": 17,
            "consume_h": 26,
            "image_url": "/api/uploads/healthy_bowl.jpg",
            "featured": False,
        },
        {
            "restaurant": "MG Road Roast & Brew",
            "category": "cafe-sandwiches",
            "name": "Pesto Mozzarella Focaccia Sandwich",
            "description": "House-baked rosemary focaccia stuffed with fresh basil pesto, roasted tomatoes, and creamy mozzarella.",
            "ingredients": "Focaccia bread, mozzarella, fresh basil, pine nuts, olive oil, cherry tomatoes, garlic, sea salt.",
            "allergens": "Gluten (Wheat), Dairy, Tree nuts (Pine nuts)",
            "storage_instructions": "Refrigerate if not eaten immediately. Reheat in a sandwich press or toaster.",
            "dietary_type": "veg",
            "original_price": 290.0,
            "discounted_price": 129.0,
            "quantity": 6,
            "unit_label": "sandwich box",
            "weight": 0.35,
            "start_h": 0,
            "end_h": 18,
            "consume_h": 24,
            "image_url": "/api/uploads/cafe_sandwich.jpg",
            "featured": True,
        },
        {
            "restaurant": "MG Road Roast & Brew",
            "category": "desserts-sweets",
            "name": "Café Dessert Tasting Box (4 pcs)",
            "description": "Fudgy dark chocolate brownie, pistachio tea-cake slice, berry tartlet, and an orange-zest muffin.",
            "ingredients": "Dark cocoa, flour, butter, brown sugar, pistachio, mixed berries, orange zest, eggs, cream.",
            "allergens": "Gluten (Wheat), Dairy, Eggs, Tree nuts (Pistachio)",
            "storage_instructions": "Keep refrigerated. Bring to room temperature 10 minutes before serving.",
            "dietary_type": "egg",
            "original_price": 480.0,
            "discounted_price": 219.0,
            "quantity": 4,
            "unit_label": "pastry box",
            "weight": 0.42,
            "start_h": 1,
            "end_h": 22,
            "consume_h": 36,
            "image_url": "/api/uploads/desserts_box.jpg",
            "featured": True,
        },
        {
            "restaurant": "MG Road Roast & Brew",
            "category": "surprise-bags",
            "name": "Barista Closing Surprise Bag",
            "description": "A surprise mix of one café sandwich or wrap plus two freshly baked pastries or cookies from the day's counter.",
            "ingredients": "Varies daily — may include wheat bread, dairy cheeses, roasted vegetables, cocoa, nuts, and seeds.",
            "allergens": "Gluten, Dairy, May contain nuts & eggs (ask counter at pickup)",
            "storage_instructions": "Check individual item wraps; refrigerate savoury items immediately.",
            "dietary_type": "veg",
            "original_price": 450.0,
            "discounted_price": 189.0,
            "quantity": 4,
            "unit_label": "bag",
            "weight": 0.55,
            "start_h": 2,
            "end_h": 21,
            "consume_h": 30,
            "image_url": "/api/uploads/surprise_bag.jpg",
            "featured": False,
        },
        {
            "restaurant": "HSR Courtyard Kitchen",
            "category": "snacks-savouries",
            "name": "Tea-Time Puff & Samosa Platter",
            "description": "Crispy flaky veg bakery puffs, spiced potato samosas, and mini spinach herb quiche bites with mint & tamarind dips.",
            "ingredients": "Wheat pastry, potato, green peas, spinach, cumin, coriander, tamarind, mint, vegetable oil.",
            "allergens": "Gluten (Wheat), Dairy (butter wash on puffs)",
            "storage_instructions": "Store chilled; re-crisp in oven or air-fryer at 170°C for 5 minutes.",
            "dietary_type": "veg",
            "original_price": 260.0,
            "discounted_price": 115.0,
            "quantity": 9,
            "unit_label": "platter (6 pcs)",
            "weight": 0.40,
            "start_h": 0,
            "end_h": 16,
            "consume_h": 24,
            "image_url": "/api/uploads/savory_snacks.jpg",
            "featured": True,
        },
        {
            "restaurant": "HSR Courtyard Kitchen",
            "category": "cafe-sandwiches",
            "name": "Smoked Pepper & Paneer Panini Duo",
            "description": "Two pressed sourdough paninis packed with smoky grilled paneer, bell peppers, and herb yogurt spread.",
            "ingredients": "Sourdough bread, paneer, capsicum, onion, Greek yogurt, paprika, oregano, olive oil.",
            "allergens": "Gluten (Wheat), Dairy",
            "storage_instructions": "Refrigerate promptly. Warm on a tawa or grill before eating.",
            "dietary_type": "veg",
            "original_price": 310.0,
            "discounted_price": 145.0,
            "quantity": 5,
            "unit_label": "duo box",
            "weight": 0.44,
            "start_h": 1,
            "end_h": 18,
            "consume_h": 26,
            "image_url": "/api/uploads/cafe_sandwich.jpg",
            "featured": False,
        },
        {
            "restaurant": "HSR Courtyard Kitchen",
            "category": "desserts-sweets",
            "name": "Dark Chocolate Walnut Brownie Trio",
            "description": "Three rich eggless dark chocolate brownies baked in-house with roasted walnuts and a crisp crackle top.",
            "ingredients": "Dark chocolate, wheat flour, cocoa powder, brown sugar, roasted walnuts, butter, vanilla extract.",
            "allergens": "Gluten (Wheat), Dairy, Tree nuts (Walnuts)",
            "storage_instructions": "Store in an airtight container; refrigerate for firmer fudge texture.",
            "dietary_type": "veg",
            "original_price": 300.0,
            "discounted_price": 135.0,
            "quantity": 6,
            "unit_label": "box of 3",
            "weight": 0.30,
            "start_h": 0,
            "end_h": 24,
            "consume_h": 48,
            "image_url": "/api/uploads/desserts_box.jpg",
            "featured": False,
        },
    ]

    created = []
    for item in defs:
        listing = FoodListing(
            restaurant_id=rest_map[item["restaurant"]].id,
            category_id=cat_map[item["category"]].id,
            name=item["name"],
            description=item["description"],
            ingredients=item["ingredients"],
            allergens=item["allergens"],
            storage_instructions=item["storage_instructions"],
            dietary_type=item["dietary_type"],
            original_price=item["original_price"],
            discounted_price=item["discounted_price"],
            quantity_available=item["quantity"],
            initial_quantity=item["quantity"],
            unit_label=item["unit_label"],
            estimated_weight_kg=item["weight"],
            pickup_start=now + timedelta(hours=item["start_h"]),
            pickup_end=now + timedelta(hours=item["end_h"]),
            consume_by=now + timedelta(hours=item["consume_h"]),
            image_url=item["image_url"],
            status="active",
            is_featured=item["featured"],
            is_sample=True,
        )
        db.session.add(listing)
        created.append(listing)

    db.session.flush()
    return created


def seed_sample_orders(customers, listings):
    if Order.query.count() > 0 or not customers or not listings:
        return

    now = utcnow()
    sample_plan = [
        # (days_ago, customer_idx, listing_idx, qty, status, payment_method, code)
        (6, 0, 0, 1, "completed", "demo_upi", "4182"),
        (5, 1, 2, 2, "completed", "demo_card", "7391"),
        (5, 2, 4, 1, "completed", "demo_upi", "2846"),
        (4, 3, 7, 1, "completed", "pay_at_pickup", "5503"),
        (3, 0, 6, 2, "completed", "demo_upi", "9014"),
        (2, 1, 9, 2, "completed", "demo_card", "3367"),
        (2, 2, 1, 1, "completed", "demo_upi", "6125"),
        (1, 0, 4, 1, "ready_for_pickup", "demo_upi", "8840"),
        (1, 3, 2, 1, "confirmed", "demo_card", "1942"),
        (0, 0, 7, 1, "pending", "demo_upi", "7720"),
    ]

    for idx, (days_ago, c_idx, l_idx, qty, status, method, code) in enumerate(sample_plan, start=1):
        customer = customers[c_idx % len(customers)]
        listing = listings[l_idx % len(listings)]
        created_at = now - timedelta(days=days_ago, hours=idx % 5)

        line_orig = round(listing.original_price * qty, 2)
        line_total = round(listing.discounted_price * qty, 2)
        line_savings = round(line_orig - line_total, 2)
        pay_status = "pay_at_pickup" if method == "pay_at_pickup" and status != "completed" else "demo_paid"

        order = Order(
            order_number=f"SS-DEMO-{1000 + idx}",
            customer_id=customer.id,
            restaurant_id=listing.restaurant_id,
            total_original_amount=line_orig,
            total_amount=line_total,
            total_savings=line_savings,
            estimated_food_saved_kg=round(listing.estimated_weight_kg * qty, 2),
            status=status,
            payment_method=method,
            payment_status=pay_status,
            pickup_code=code,
            notes="Sample seeded order for EDP demo dashboard.",
            is_sample=True,
            created_at=created_at,
            updated_at=created_at,
        )
        order.items = [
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
        ]
        db.session.add(order)


def seed_contact_messages():
    if ContactMessage.query.count() > 0:
        return
    db.session.add(
        ContactMessage(
            name="Aditi Sharma (Sample)",
            email="aditi.sample@example.com",
            subject="Interested in onboarding our college café",
            message="Hi Rasheeda & Ramya! We run a campus bakery café in Bengaluru and would love to list unsold puffs and pastries each evening.",
            status="new",
        )
    )


def run_seed():
    _require_env_passwords()
    app = create_app()
    with app.app_context():
        db.create_all()
        cat_map = seed_categories()
        seed_admin()
        customers = seed_customers()
        rest_map = seed_restaurants()
        listings = seed_listings(rest_map, cat_map)
        seed_sample_orders(customers, listings)
        seed_contact_messages()
        db.session.commit()
        print("SECOND SERVE sample data seeded successfully!")
        print(f"  Categories:  {Category.query.count()}")
        print(f"  Customers:   {User.query.filter_by(role='customer').count()}")
        print(f"  Restaurants: {Restaurant.query.count()}")
        print(f"  Listings:    {FoodListing.query.count()}")
        print(f"  Orders:      {Order.query.count()}")
        print(f"  Admin email: {DEMO_ADMIN_EMAIL}")


if __name__ == "__main__":
    run_seed()
