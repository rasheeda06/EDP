"""
Secure CLI script to create the first admin account (or add another admin).

Usage:
    python create_admin.py

Or non-interactively via environment variables:
    ADMIN_NAME="Site Admin" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="..." python create_admin.py

Admin registration is intentionally NOT exposed as a public API endpoint.
"""

import getpass
import os
import sys

from app import create_app
from database import db
from models import User
from utils.validators import is_valid_email, validate_password


def main():
    app = create_app()
    with app.app_context():
        name = os.environ.get("ADMIN_NAME", "").strip()
        email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
        password = os.environ.get("ADMIN_PASSWORD", "")

        if not name:
            name = input("Admin full name: ").strip()
        if not email:
            email = input("Admin email address: ").strip().lower()

        if len(name) < 2:
            print("Error: Name must be at least 2 characters.")
            sys.exit(1)
        if not is_valid_email(email):
            print("Error: Please enter a valid email address.")
            sys.exit(1)
        if User.query.filter_by(email=email).first():
            print(f"Error: An account with email '{email}' already exists.")
            sys.exit(1)

        if not password:
            password = getpass.getpass("Admin password (min 8 chars, letters + numbers): ")
            confirm = getpass.getpass("Confirm admin password: ")
            if password != confirm:
                print("Error: Passwords do not match.")
                sys.exit(1)

        pwd_err = validate_password(password)
        if pwd_err:
            print(f"Error: {pwd_err}")
            sys.exit(1)

        admin = User(
            full_name=name,
            email=email,
            phone=os.environ.get("ADMIN_PHONE", "").strip(),
            address="Second Serve HQ, Bengaluru",
            role="admin",
            is_active=True,
            is_sample=False,
        )
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        print(f"Admin account created successfully for {admin.email}")


if __name__ == "__main__":
    main()
