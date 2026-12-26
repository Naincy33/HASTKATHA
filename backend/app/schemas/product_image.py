from pydantic import BaseModel, HttpUrl
from typing import Optional


class ProductImageCreate(BaseModel):
    product_id: int
    image_url: str
    is_primary: bool = False
    source_page_url: Optional[str] = None
    photographer: Optional[str] = None
    license_name: Optional[str] = None
    license_url: Optional[str] = None


class ProductImageResponse(BaseModel):
    id: int
    product_id: int
    image_url: str
    is_primary: bool
    source_page_url: Optional[str] = None
    photographer: Optional[str] = None
    license_name: Optional[str] = None
    license_url: Optional[str] = None

    class Config:
        from_attributes = True
