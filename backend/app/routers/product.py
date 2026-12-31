from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_artisan
from app.models.product import Product
from app.models.artisan import Artisan
from app.models.product_image import ProductImage
from app.models.craft import Craft
from app.models.user import User
from app.schemas.product import ProductCreate, ProductInventoryUpdate, ProductResponse


router = APIRouter(prefix="/products", tags=["Products"])


def _verified_public_products_query(db: Session):
    return (
        db.query(Product)
        .join(Artisan, Product.artisan_id == Artisan.id)
        .join(User, Artisan.user_id == User.id)
        .filter(
            Product.is_active.is_(True),
            or_(
                Product.is_demo.is_(True),
                and_(
                    Artisan.verification_status == "verified",
                    User.role == "artisan",
                    User.is_active.is_(True),
                ),
            ),
        )
    )


@router.post("/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(
        Artisan.user_id == current_user.id,
        Artisan.verification_status == "verified",
    ).first()
    if not artisan:
        raise HTTPException(status_code=403, detail="A verified artisan profile is required.")

    craft = db.query(Craft).filter(Craft.id == product_data.craft_id).first()
    if not craft:
        raise HTTPException(status_code=404, detail="Craft not found")

    product = Product(
        artisan_id=artisan.id,
        craft_id=product_data.craft_id,
        name=product_data.name.strip(),
        description=product_data.description.strip() if product_data.description else None,
        price=product_data.price,
        stock=product_data.stock,
        material=product_data.material.strip() if product_data.material else None,
        dimensions=product_data.dimensions,
        production_time_days=product_data.production_time_days,
        # A product becomes public only after an owned, persistent image is attached.
        is_active=False,
        is_demo=False,
        source_name=None,
        source_url=None,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/my", response_model=list[ProductResponse])
def get_my_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    if not artisan:
        raise HTTPException(status_code=403, detail="Verified seller profile not found.")
    return (
        db.query(Product)
        .filter(Product.artisan_id == artisan.id, Product.is_demo.is_(False))
        .order_by(Product.id.desc())
        .all()
    )


@router.patch("/{product_id}/inventory", response_model=ProductResponse)
def update_my_product(
    product_id: int,
    updates: ProductInventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_artisan),
):
    artisan = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.artisan_id == artisan.id,
        Product.is_demo.is_(False),
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Your product was not found.")

    changes = {
        field: value
        for field, value in updates.model_dump(exclude_unset=True).items()
        if value is not None
    }
    if not changes:
        raise HTTPException(status_code=400, detail="Provide a price, stock or listing-status update.")

    if changes.get("is_active") is True:
        has_image = db.query(ProductImage.id).filter(ProductImage.product_id == product.id).first()
        if not has_image:
            raise HTTPException(status_code=400, detail="Upload a product photo before publishing this listing.")

    for field, value in changes.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


@router.get("/", response_model=list[ProductResponse])
def get_all_products(
    search: Optional[str] = Query(default=None, max_length=120),
    craft_id: Optional[int] = Query(default=None, gt=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = _verified_public_products_query(db).join(Craft, Product.craft_id == Craft.id)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(term),
                Product.description.ilike(term),
                Product.material.ilike(term),
                Craft.name.ilike(term),
            )
        )
    if craft_id:
        query = query.filter(Product.craft_id == craft_id)
    return query.order_by(Product.id.desc()).offset(skip).limit(limit).all()


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = _verified_public_products_query(db).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product
