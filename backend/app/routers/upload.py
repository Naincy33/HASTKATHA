from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.dependencies import require_artisan
from app.models.user import User
from app.services.storage_service import upload_product_image


router = APIRouter(prefix="/upload", tags=["Upload"])

ALLOWED_TYPES = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (".webp", lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP"),
}


@router.post("/product-image")
async def upload_product_image_endpoint(
    file: UploadFile = File(...),
    current_user: User = Depends(require_artisan),
):
    content_type = file.content_type or ""
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG, PNG and WEBP images are allowed.")

    contents = await file.read(10 * 1024 * 1024 + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The selected image is empty.")
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be 10 MB or smaller.")

    extension, signature_check = ALLOWED_TYPES[content_type]
    if not signature_check(contents):
        raise HTTPException(status_code=400, detail="The file contents do not match the selected image type.")

    try:
        uploaded = upload_product_image(
            contents=contents,
            filename=(file.filename or "artisan-product").replace("/", "_").replace("\\", "_")[:120] + extension,
            content_type=content_type,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return {
        "success": True,
        "filename": uploaded["public_id"],
        "image_url": uploaded["image_url"],
        "message": "Product image uploaded to persistent cloud storage.",
    }
