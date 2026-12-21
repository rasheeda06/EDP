# SECOND SERVE — Good Food Deserves Another Chance

**SECOND SERVE** is a full-stack surplus food marketplace web application built as a college **Entrepreneurship Development Programme (EDP)** startup project by **Rasheeda** and **Ramya**.

It connects local restaurants, bakeries, and cafés in Bengaluru with customers who want to buy safe, eligible surplus food at discounted prices before its collection deadline.

> **Demo & Fictional Data Notice:** All seeded restaurants, food listings, orders, testimonials, and contact details are **fictional sample data** created for academic demonstration. All payments are **simulated demo payments** (no real payment gateway is connected and no real money is charged). No regulatory/FSSAI certification is claimed.

---

## Features

### Public Website
- Responsive startup landing page with hero search, live featured deals, categories, 3-step guide, benefits split, live database sustainability impact metrics, clearly labelled sample testimonials, and safety disclaimer.
- **About Us**, **How It Works**, **Browse Food**, **Food Details**, **Contact Us**, **Login**, and **Registration** pages.
- Search by food name/restaurant and filter by category, restaurant, dietary type, maximum price, and sort order.

### Customer Dashboard (`/customer`)
- Register, log in, update profile, change password, and log out.
- Browse food details with original price, discounted price, savings, ingredients, allergens, storage instructions, pickup window, and consume-by deadline.
- Persistent cart supporting multi-restaurant orders (automatically split per restaurant inside one atomic DB transaction).
- Simulated demo payment (`Demo UPI`, `Demo Card`, `Pay at Pickup`) with order confirmation, 4-digit pickup code, order history, and eligible order cancellation (auto-restores stock).

### Restaurant Partner Dashboard (`/restaurant`)
- Register a restaurant account and manage pickup address/counter notes.
- Create, edit, delete, pause, and mark surplus food listings as sold out with **real image file upload** (PNG/JPG/WEBP validated with Pillow).
- Mandatory food safety fields: ingredients, allergens, storage instructions, pickup window, and consume-by deadline (expired items cannot be listed or ordered).
- View and manage **only your own restaurant's** orders: accept, mark ready for pickup, complete pickup, or reject (auto-restores stock).
- Live analytics charts for recovered revenue, order statuses, and surplus food rescued (kg).

### Admin Dashboard (`/admin`)
- Strictly protected by server-side role-based authorization (`admin` role only).
- Admin registration is **never exposed publicly**; create additional admins via `backend/create_admin.py`.
- Platform KPIs: total customers, restaurants, food listings, active listings, orders, completed orders, demo revenue, customer savings, food saved (kg), and estimated CO₂e avoided.
- Manage restaurants (activate/deactivate), customers (activate/deactivate), food listings (pause/resume/remove), orders, and Contact Us inquiries.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, JavaScript, HTML5, CSS3, React Router 6, Lucide React |
| **Backend** | Python 3.12, Flask 3, Flask REST API, Flask-CORS, PyJWT, Werkzeug password hashing, Pillow |
| **Database** | SQLite + SQLAlchemy ORM (with foreign keys, WAL mode, atomic stock transactions) |
| **Testing** | Pytest |

---

## Project Structure

```text
SECOND-SERVE/
├── backend/
│   ├── app.py                   # Flask app factory & error handlers
│   ├── config.py                # Env-driven configuration
│   ├── database.py              # SQLAlchemy instance & SQLite PRAGMAs
│   ├── create_admin.py          # Secure CLI to create first admin account
│   ├── seed.py                  # Idempotent Bengaluru sample data seeder
│   ├── requirements.txt
│   ├── .env.example
│   ├── models/                  # User, Restaurant, Category, FoodListing, Order, OrderItem, ContactMessage
│   ├── routes/                  # auth, public, food, order, restaurant, admin blueprints
│   ├── services/                # JWT auth, transactional orders, uploads, analytics stats
│   ├── utils/                   # Role decorators & input validators
│   ├── uploads/                 # Seeded food photos + uploaded listing images
│   └── tests/test_api.py        # Automated API & security tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js           # Proxies /api to http://127.0.0.1:5000 in dev
│   ├── .env.example
│   └── src/
│       ├── assets/              # Hero image
│       ├── components/          # Navbar, Footer, FoodCard, Charts, SafetyBanner, Modal, ProtectedRoute
│       ├── context/             # AuthContext, CartContext, ToastContext
│       ├── layouts/             # PublicLayout, DashboardLayout
│       ├── pages/               # public/, customer/, restaurant/, admin/
│       ├── services/            # REST API clients
│       ├── styles/              # variables.css, global.css, components.css, dashboard.css
│       ├── utils/               # Formatters & helpers
│       ├── App.jsx
│       └── main.jsx
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Installation

### 1. Backend Setup (Flask + SQLite)

```powershell
cd c:\EDP\SECOND-SERVE\backend

# Create & activate virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Configure environment variables (skip if backend/.env already exists)
Copy-Item .env.example .env
# Edit backend/.env to set SECRET_KEY, JWT_SECRET_KEY, and demo passwords

# Seed database with fictional Bengaluru sample data
python seed.py

# Start Flask API server (http://localhost:5000)
python app.py
```

#### Creating the First Admin Account Securely
Admin accounts cannot be registered via the website or public API. To create a new admin interactively:

```powershell
cd c:\EDP\SECOND-SERVE\backend
.\.venv\Scripts\python.exe create_admin.py
```

### 2. Frontend Setup (React + Vite)

Open a **second terminal**:

```powershell
cd c:\EDP\SECOND-SERVE\frontend

# Install dependencies
npm install

# Start Vite dev server (http://localhost:5173)
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:5000` (or configure `VITE_API_BASE_URL` in `frontend/.env`).

---

## Demo Login Credentials (Local Seed)

Passwords are read from `backend/.env` when `seed.py` runs (never hardcoded in source files).

| Role | Email | Env Variable | Default Local Demo Setup |
| --- | --- | --- | --- |
| **Customer** | `customer@secondserve.demo` | `DEMO_CUSTOMER_PASSWORD` | Set in your local `backend/.env` |
| **Restaurant (Koramangala Crumb)** | `bakery@secondserve.demo` | `DEMO_RESTAURANT_PASSWORD` | Set in your local `backend/.env` |
| **Restaurant (Indiranagar Spice Bowl)** | `spicebowl@secondserve.demo` | `DEMO_RESTAURANT_PASSWORD` | Set in your local `backend/.env` |
| **Restaurant (Jayanagar Green Tiffin)** | `greentiffin@secondserve.demo` | `DEMO_RESTAURANT_PASSWORD` | Set in your local `backend/.env` |
| **Restaurant (MG Road Roast & Brew)** | `roastbrew@secondserve.demo` | `DEMO_RESTAURANT_PASSWORD` | Set in your local `backend/.env` |
| **Restaurant (HSR Courtyard Kitchen)** | `courtyard@secondserve.demo` | `DEMO_RESTAURANT_PASSWORD` | Set in your local `backend/.env` |
| **Admin** | `admin@secondserve.demo` | `DEMO_ADMIN_PASSWORD` | Set in your local `backend/.env` |

---

## API Overview

| Method & Endpoint | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | API health check |
| `GET /api/categories` | Public | List food categories with active counts |
| `GET /api/restaurants` | Public | List active partner restaurants |
| `GET /api/stats/impact` | Public | Live sustainability impact metrics |
| `GET /api/foods` | Public | Browse/search/filter active non-expired surplus food |
| `GET /api/foods/<id>` | Public | Detailed listing with ingredients & allergens |
| `POST /api/contact` | Public | Submit contact inquiry |
| `POST /api/auth/register` | Public | Register customer or restaurant (`admin` rejected) |
| `POST /api/auth/login` | Public | Authenticate & receive JWT |
| `GET /api/auth/me` | Auth | Current user profile |
| `PUT /api/auth/profile` | Auth | Update profile |
| `PUT /api/auth/change-password` | Auth | Change password |
| `POST /api/orders` | Customer | Transactional order placement with atomic stock check |
| `GET /api/orders/my` | Customer | Customer order history |
| `GET /api/orders/<id>` | Customer/Admin | Order detail & pickup code |
| `POST /api/orders/<id>/cancel` | Customer | Cancel eligible order & restore stock |
| `GET /api/restaurant/stats` | Restaurant | Sales & waste-reduction analytics |
| `GET/PUT /api/restaurant/profile` | Restaurant | View/update own restaurant profile |
| `GET/POST /api/restaurant/listings` | Restaurant | List or create own surplus listings (supports file upload) |
| `GET/PUT/DELETE /api/restaurant/listings/<id>` | Restaurant | Manage own listing only (403 on others) |
| `POST /api/restaurant/listings/<id>/sold-out` | Restaurant | Mark own listing sold out |
| `GET /api/restaurant/orders` | Restaurant | View own restaurant's incoming orders |
| `PUT /api/restaurant/orders/<id>/status` | Restaurant | Accept, mark ready, complete, or reject order |
| `GET /api/admin/stats` | Admin | Platform KPIs & daily trend series |
| `GET /api/admin/customers` | Admin | List/search customers |
| `PUT /api/admin/users/<id>/status` | Admin | Activate/deactivate customer account |
| `GET /api/admin/restaurants` | Admin | List/search restaurants |
| `PUT /api/admin/restaurants/<id>` | Admin | Activate/deactivate restaurant |
| `GET /api/admin/listings` | Admin | Moderate all food listings |
| `PUT/DELETE /api/admin/listings/<id>` | Admin | Pause/resume/remove listings |
| `GET /api/admin/orders` | Admin | View all orders across platform |
| `GET/PUT /api/admin/messages` | Admin | View & mark contact inquiries reviewed |

---

## Running Tests

```powershell
cd c:\EDP\SECOND-SERVE\backend
.\.venv\Scripts\pytest.exe tests/test_api.py -v
```

Frontend production build check:

```powershell
cd c:\EDP\SECOND-SERVE\frontend
npm run build
```

---

## Credits

Developed by **Rasheeda & Ramya** for the College Entrepreneurship Development Programme (EDP).
