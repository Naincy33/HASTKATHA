from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user

from app.models.product import Product
from app.models.artisan import Artisan
from app.models.craft import Craft
from app.models.user import User

from app.schemas.product import ProductCreate, ProductResponse


router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


# ============================================================
# CREATE PRODUCT
# ============================================================

@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED
)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # --------------------------------------------------------
    # Check artisan profile
    # --------------------------------------------------------

    artisan = (
        db.query(Artisan)
        .filter(
            Artisan.user_id == current_user.id
        )
        .first()
    )

    if not artisan:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only artisans can create products"
        )

    # --------------------------------------------------------
    # Check craft
    # --------------------------------------------------------

    craft = (
        db.query(Craft)
        .filter(
            Craft.id == product_data.craft_id
        )
        .first()
    )

    if not craft:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Craft not found"
        )

    # --------------------------------------------------------
    # Create product
    # --------------------------------------------------------

    product = Product(
        artisan_id=artisan.id,
        craft_id=product_data.craft_id,
        name=product_data.name,
        description=product_data.description,
        price=product_data.price,
        stock=product_data.stock,
        material=product_data.material,
        dimensions=product_data.dimensions,
        production_time_days=product_data.production_time_days,
        is_active=True
    )

    db.add(product)
    db.commit()
    db.refresh(product)

    return product


# ============================================================
# GET CURRENT ARTISAN'S PRODUCTS
# IMPORTANT:
# This route MUST come before /{product_id}
# ============================================================

@router.get(
    "/my",
    response_model=list[ProductResponse]
)
def get_my_products(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # --------------------------------------------------------
    # Find artisan profile
    # --------------------------------------------------------

    artisan = (
        db.query(Artisan)
        .filter(
            Artisan.user_id == current_user.id
        )
        .first()
    )

    if not artisan:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seller profile not found"
        )

    # --------------------------------------------------------
    # Get artisan products
    # --------------------------------------------------------

    products = (
        db.query(Product)
        .filter(
            Product.artisan_id == artisan.id
        )
        .order_by(Product.id.desc())
        .all()
    )

    return products


# ============================================================
# GET ALL ACTIVE PRODUCTS
# ============================================================

@router.get(
    "/",
    response_model=list[ProductResponse]
)
def get_all_products(
    search: Optional[str] = Query(default=None, max_length=120),
    craft_id: Optional[int] = Query(default=None, gt=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = (
        db.query(Product)
        .outerjoin(Craft, Product.craft_id == Craft.id)
        .filter(Product.is_active == True)
    )

    # Search across product name, description, material and craft name.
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

    # --------------------------------------------------------
    # Filter by craft
    # --------------------------------------------------------

    if craft_id:
        query = query.filter(
            Product.craft_id == craft_id
        )

    # --------------------------------------------------------
    # Pagination
    # --------------------------------------------------------

    products = (
        query
        .order_by(Product.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return products


# ============================================================
# GET SINGLE PRODUCT
# IMPORTANT:
# Keep this AFTER /my
# ============================================================

@router.get(
    "/{product_id}",
    response_model=ProductResponse
)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = (
        db.query(Product)
        .filter(
            Product.id == product_id,
            Product.is_active == True
        )
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )

    return product