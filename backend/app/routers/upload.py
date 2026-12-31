from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import require_artisan
from app.models.uploaded_asset import UploadedAsset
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
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    content_type = file.content_type or ""
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG, PNG and WEBP images are allowed.")

    has_cloudinary = all((
        settings.CLOUDINARY_CLOUD_NAME,
        settings.CLOUDINARY_API_KEY,
        settings.CLOUDINARY_API_SECRET,
    ))
    size_limit = 10 * 1024 * 1024 if has_cloudinary else 4 * 1024 * 1024
    contents = await file.read(size_limit + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The selected image is empty.")
    if len(contents) > size_limit:
        limit_label = "10 MB" if has_cloudinary else "4 MB"
        raise HTTPException(status_code=400, detail=f"Image must be {limit_label} or smaller.")

    extension, signature_check = ALLOWED_TYPES[content_type]
    if not signature_check(contents):
        raise HTTPException(status_code=400, detail="The file contents do not match the selected image type.")

    safe_name = (file.filename or "artisan-product").replace("/", "_").replace("\\", "_")[:120]
    if has_cloudinary:
        try:
            uploaded = upload_product_image(
                contents=contents,
                filename=safe_name + extension,
                content_type=content_type,
            )
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc
        return {
            "success": True,
            "filename": uploaded["public_id"],
            "image_url": uploaded["image_url"],
            "message": "Product image uploaded to persistent cloud storage.",
        }

    # Small-MVP fallback: persist small images in PostgreSQL so Render restarts
    # do not erase them. For larger catalogues, configure Cloudinary above.
    asset = UploadedAsset(
        id=str(uuid4()),
        user_id=current_user.id,
        filename=safe_name + extension,
        content_type=content_type,
        content=contents,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {
        "success": True,
        "filename": asset.filename,
        "image_url": f"/upload/assets/{asset.id}",
        "message": "Product image saved persistently in the HASTKATHA database.",
    }


@router.get("/assets/{asset_id}")
def get_uploaded_asset(asset_id: str, db: Session = Depends(get_db)):
    asset = db.query(UploadedAsset).filter(UploadedAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Image not found.")
    return Response(
        content=asset.content,
        media_type=asset.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
