from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_artisan
from app.models.artisan import Artisan
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.uploaded_asset import UploadedAsset
from app.models.user import User
from app.schemas.product_image import ProductImageCreate, ProductImageResponse


router = APIRouter(prefix="/product-image", tags=["Product Image"])


@router.post("/", response_model=ProductImageResponse, status_code=status.HTTP_201_CREATED)
def create_product_image(
    image_data: ProductImageCreate,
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

    parsed = urlparse(image_data.image_url)
    if image_data.image_url.startswith("/upload/assets/"):
        asset_id = image_data.image_url.rsplit("/", 1)[-1]
        asset = db.query(UploadedAsset).filter(
            UploadedAsset.id == asset_id,
            UploadedAsset.user_id == current_user.id,
        ).first()
        if not asset:
            raise HTTPException(status_code=400, detail="The uploaded image was not found or does not belong to this seller.")
    elif parsed.scheme == "https" and parsed.hostname == "res.cloudinary.com":
        pass
    else:
        raise HTTPException(status_code=400, detail="Use an image uploaded to HASTKATHA's verified image storage.")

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
    product.is_active = True
    db.commit()
    db.refresh(image)
    return image


@router.get("/product/{product_id}", response_model=list[ProductImageResponse])
def get_product_images(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return db.query(ProductImage).filter(
        ProductImage.product_id == product_id
    ).order_by(ProductImage.is_primary.desc(), ProductImage.id.asc()).all()


@router.get("/{image_id}", response_model=ProductImageResponse)
def get_product_image(image_id: int, db: Session = Depends(get_db)):
    image = db.query(ProductImage).filter(ProductImage.id == image_id).first()
    if not image:
        raise HTTPException(status_code=404, detail="Product image not found")
    return image
