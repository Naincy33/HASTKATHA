from pydantic import BaseModel, Field
from typing import Optional


class ProductCreate(BaseModel):
    craft_id: int
    name: str = Field(min_length=2, max_length=200)
    description: Optional[str] = None
    price: float = Field(gt=0)
    stock: int = Field(default=1, ge=0)
    material: Optional[str] = None
    dimensions: Optional[str] = None
    production_time_days: Optional[int] = None


class ProductResponse(BaseModel):
    id: int
    artisan_id: int
    craft_id: int
    name: str
    description: Optional[str] = None
    price: float
    compare_at_price: Optional[float] = None
    stock: int
    material: Optional[str] = None
    dimensions: Optional[str] = None
    production_time_days: Optional[int] = None
    is_active: bool
    is_demo: bool = False
    source_name: Optional[str] = None
    source_url: Optional[str] = None

    class Config:
        from_attributes = True
