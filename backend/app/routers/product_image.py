from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_artisan
from app.models.artisan import Artisan
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.user import User
from app.schemas.product_image import ProductImageCreate, ProductImageResponse


router = APIRouter(prefix="/product-image", tags=["Product Image"])
LOCAL_UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "products"


def _is_allowed_image_url(image_url: str, request: Request) -> bool:
    parsed = urlparse(image_url)

    if parsed.scheme == "https" and parsed.hostname == "res.cloudinary.com":
        return parsed.path.startswith("/") and ".." not in parsed.path.split("/")

    # Local URLs are accepted only when they point to a file created by our
    # authenticated upload endpoint on this same backend.
    if parsed.scheme or parsed.netloc:
        if parsed.scheme not in {"http", "https"} or parsed.hostname != request.url.hostname:
            return False
    path = parsed.path
    if not path.startswith("/uploads/products/") or ".." in path.split("/"):
        return False
    filename = Path(path).name
    if filename != path.rsplit("/", 1)[-1] or not filename:
        return False
    return (LOCAL_UPLOAD_DIR / filename).is_file()


@router.post("/", response_model=ProductImageResponse, status_code=status.HTTP_201_CREATED)
def create_product_image(
    image_data: ProductImageCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(
        Artisan.user_id == current_user.id,
        Artisan.verification_status == "verified",
    ).first()
    product = db.query(Product).filter(
        Product.id == image_data.product_id,
        Product.artisan_id == artisan.id,
        Product.is_demo.is_(False),
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Your product was not found.")

    if not _is_allowed_image_url(image_data.image_url, request):
        raise HTTPException(
            status_code=400,
            detail="Use a photo uploaded through HASTKATHA's authenticated image-upload endpoint.",
        )

    if image_data.is_primary:
        db.query(ProductImage).filter(
            ProductImage.product_id == product.id
        ).update({ProductImage.is_primary: False})

    image = ProductImage(
        product_id=product.id,
        image_url=image_data.image_url,
        is_primary=image_data.is_primary,
        source_page_url=None,
        photographer=None,
        license_name=None,
        license_url=None,
    )
    db.add(image)
    # Attaching a photo does not publish the listing. The seller must explicitly
    # publish after reviewing the generated details, price and stock.
    db.commit()
    db.refresh(image)
    return image


@router.get("/product/{product_id}", response_model=list[ProductImageResponse])
def get_product_images(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    return db.query(ProductImage).filter(
        ProductImage.product_id == product_id
    ).order_by(ProductImage.is_primary.desc(), ProductImage.id.asc()).all()


@router.get("/{image_id}", response_model=ProductImageResponse)
def get_product_image(image_id: int, db: Session = Depends(get_db)):
    image = db.query(ProductImage).join(Product, Product.id == ProductImage.product_id).filter(
        ProductImage.id == image_id,
        Product.is_active.is_(True),
    ).first()
    if not image:
        raise HTTPException(status_code=404, detail="Product image not found")
    return image
