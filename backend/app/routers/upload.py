import hashlib
import time
from pathlib import Path
from uuid import uuid4

import requests
from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status

from app.config import settings
from app.dependencies import require_artisan
from app.models.user import User


router = APIRouter(prefix="/upload", tags=["Upload"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "products"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (".webp", lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"),
}
MAX_IMAGE_BYTES = 10 * 1024 * 1024


def _upload_to_cloudinary(contents: bytes, filename: str, content_type: str) -> str:
    cloud_name = settings.CLOUDINARY_CLOUD_NAME
    api_key = settings.CLOUDINARY_API_KEY
    api_secret = settings.CLOUDINARY_API_SECRET

    configured = [bool(value) for value in (cloud_name, api_key, api_secret)]
    if any(configured) and not all(configured):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Image storage is only partially configured. Complete the Cloudinary environment settings.",
        )

    if all(configured):
        timestamp = int(time.time())
        folder = "hastkatha/products"
        params = {"folder": folder, "timestamp": timestamp}
        signing_payload = "&".join(f"{key}={params[key]}" for key in sorted(params)) + api_secret
        signature = hashlib.sha1(signing_payload.encode("utf-8")).hexdigest()
        try:
            response = requests.post(
                f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload",
                data={"api_key": api_key, **params, "signature": signature},
                files={"file": (filename, contents, content_type)},
                timeout=30,
            )
            response.raise_for_status()
            image_url = response.json().get("secure_url")
            if not image_url:
                raise RuntimeError("Cloudinary did not return a secure image URL.")
            return image_url
        except requests.RequestException as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="The image storage service could not save this photo. Please retry.",
            ) from exc

    # Local storage is convenient for development. Configure Cloudinary for
    # durable images on hosts whose filesystem is ephemeral (such as Render).
    filename_on_disk = f"{uuid4().hex}{ALLOWED_TYPES[content_type][0]}"
    target = UPLOAD_DIR / filename_on_disk
    target.write_bytes(contents)
    return f"/uploads/products/{filename_on_disk}"


@router.post("/product-image")
async def upload_product_image(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(require_artisan),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG and WEBP images are allowed.",
        )

    contents = await file.read(MAX_IMAGE_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be smaller than 10 MB.")

    extension, signature_check = ALLOWED_TYPES[file.content_type]
    if not signature_check(contents):
        raise HTTPException(
            status_code=400,
            detail="The file contents do not match the selected image type.",
        )

    safe_name = Path(file.filename or f"product{extension}").name
    image_url = _upload_to_cloudinary(contents, safe_name, file.content_type)

    return {
        "success": True,
        "filename": safe_name,
        "image_url": image_url,
        "message": "Product image uploaded successfully.",
        "storage": "cloudinary" if image_url.startswith("https://res.cloudinary.com/") else "local",
    }
