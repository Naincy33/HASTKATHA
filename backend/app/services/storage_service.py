import hashlib
import time

import requests

from app.config import settings


def upload_product_image(contents: bytes, filename: str, content_type: str) -> dict:
    cloud_name = settings.CLOUDINARY_CLOUD_NAME
    api_key = settings.CLOUDINARY_API_KEY
    api_secret = settings.CLOUDINARY_API_SECRET

    if not all((cloud_name, api_key, api_secret)):
        raise RuntimeError(
            "Persistent image storage is not configured. Add CLOUDINARY_CLOUD_NAME, "
            "CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to the backend environment."
        )

    timestamp = str(int(time.time()))
    folder = "hastkatha/products"
    signature_params = {"folder": folder, "timestamp": timestamp}
    signature_source = "&".join(
        f"{key}={value}" for key, value in sorted(signature_params.items())
    ) + api_secret
    signature = hashlib.sha1(signature_source.encode("utf-8")).hexdigest()

    try:
        response = requests.post(
            f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload",
            data={
                **signature_params,
                "api_key": api_key,
                "signature": signature,
            },
            files={"file": (filename, contents, content_type)},
            timeout=60,
        )
        response.raise_for_status()
        result = response.json()
    except requests.RequestException as exc:
        detail = "Image hosting request failed."
        if getattr(exc, "response", None) is not None:
            try:
                detail = exc.response.json().get("error", {}).get("message", detail)
            except Exception:
                pass
        raise RuntimeError(detail) from exc

    secure_url = result.get("secure_url")
    public_id = result.get("public_id")
    if not secure_url or not public_id:
        raise RuntimeError("Image hosting returned an incomplete upload response.")

    return {
        "image_url": secure_url,
        "public_id": public_id,
        "width": result.get("width"),
        "height": result.get("height"),
        "format": result.get("format"),
    }
