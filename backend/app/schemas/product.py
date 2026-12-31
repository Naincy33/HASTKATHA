from pydantic import BaseModel, Field
from typing import Optional


class ProductCreate(BaseModel):
    craft_id: int = Field(gt=0)
    name: str = Field(min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    price: float = Field(gt=0)
    stock: int = Field(default=1, ge=0)
    material: Optional[str] = Field(default=None, max_length=150)
    dimensions: Optional[str] = Field(default=None, max_length=100)
    production_time_days: Optional[int] = Field(default=None, ge=0, le=365)


class ProductInventoryUpdate(BaseModel):
    price: Optional[float] = Field(default=None, gt=0)
    stock: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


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
