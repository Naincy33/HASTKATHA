import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.dependencies import require_artisan
from app.models.user import User
from app.services.ai_listing_service import generate_product_listing


router = APIRouter(prefix="/api/ai", tags=["AI Listing"])

ALLOWED_TYPES = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (".webp", lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP"),
}


@router.post("/generate-listing")
async def generate_listing(
    file: UploadFile = File(...),
    current_user: User = Depends(require_artisan),
):
    content_type = file.content_type or ""
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG, PNG and WEBP images are allowed.")

    image_bytes = await file.read(10 * 1024 * 1024 + 1)
    if not image_bytes or len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be non-empty and 10 MB or smaller.")

    extension, signature_check = ALLOWED_TYPES[content_type]
    if not signature_check(image_bytes):
        raise HTTPException(status_code=400, detail="The file contents do not match the selected image type.")

    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(prefix="hastkatha-ai-", suffix=extension, delete=False) as temp:
            temp.write(image_bytes)
            temp_path = Path(temp.name)

        listing = generate_product_listing(str(temp_path))
        return {"success": True, "data": listing}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI listing generation failed: {str(exc)}") from exc
    finally:
        if temp_path and temp_path.exists():
            temp_path.unlink(missing_ok=True)
