"""Safe image upload handling with Pillow validation."""

import uuid
from pathlib import Path
from typing import Optional, Tuple

from flask import current_app
from PIL import Image, UnidentifiedImageError
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename


def save_uploaded_image(file_storage: FileStorage) -> Tuple[Optional[str], Optional[str]]:
    """Validate and save an uploaded food image, returning its API path (/api/uploads/<name>)."""
    if not file_storage or not file_storage.filename:
        return None, "No image file provided."

    original_name = secure_filename(file_storage.filename)
    if "." not in original_name:
        return None, "Image file must have a valid extension (png, jpg, jpeg, webp)."

    ext = original_name.rsplit(".", 1)[1].lower()
    allowed = current_app.config["ALLOWED_EXTENSIONS"]
    if ext not in allowed:
        return None, f"Unsupported image type '.{ext}'. Allowed: {', '.join(sorted(allowed))}."

    # Verify actual image bytes with Pillow to prevent disguised non-image uploads.
    file_storage.stream.seek(0)
    try:
        with Image.open(file_storage.stream) as img:
            img.verify()
        file_storage.stream.seek(0)
        with Image.open(file_storage.stream) as img:
            if img.mode in ("RGBA", "P") and ext in ("jpg", "jpeg"):
                img = img.convert("RGB")
            img.thumbnail((1200, 900))
            filename = f"user_{uuid.uuid4().hex}.{ext}"
            upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
            upload_dir.mkdir(parents=True, exist_ok=True)
            dest = upload_dir / filename
            img_format = "JPEG" if ext in ("jpg", "jpeg") else ext.upper()
            img.save(dest, format=img_format, quality=88)
    except (UnidentifiedImageError, OSError, ValueError):
        return None, "Uploaded file is not a valid image."

    return f"/api/uploads/{filename}", None
