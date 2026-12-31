import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.dependencies import require_artisan
from app.models.user import User
from app.services.ai_listing_service import generate_product_listing


router = APIRouter(prefix="/api/ai", tags=["AI Listing"])

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_IMAGE_BYTES = 10 * 1024 * 1024


@router.post("/generate-listing")
async def generate_listing(
    file: UploadFile = File(...),
    current_user: User = Depends(require_artisan),
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPG, PNG and WEBP images are allowed.",
        )

    image_bytes = await file.read(MAX_IMAGE_BYTES + 1)
    if not image_bytes:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be smaller than 10 MB.")

    suffix = ALLOWED_IMAGE_TYPES[file.content_type]
    if file.content_type == "image/jpeg" and not image_bytes.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="The file is not a valid JPEG image.")
    if file.content_type == "image/png" and not image_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        raise HTTPException(status_code=400, detail="The file is not a valid PNG image.")
    if file.content_type == "image/webp" and not (
        len(image_bytes) >= 12 and image_bytes[:4] == b"RIFF" and image_bytes[8:12] == b"WEBP"
    ):
        raise HTTPException(status_code=400, detail="The file is not a valid WEBP image.")

    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(prefix="hastkatha-ai-", suffix=suffix, delete=False) as temp_file:
            temp_file.write(image_bytes)
            temporary_path = temp_file.name

        listing = generate_product_listing(temporary_path)
        return {"success": True, "data": listing}
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI listing generation failed. Check the AI service configuration and try again.",
        ) from exc
    finally:
        if temporary_path:
            Path(temporary_path).unlink(missing_ok=True)
