from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import Optional, List
from datetime import datetime
from uuid import UUID

class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="product name")
    description: Optional[str] = Field(None, description="product description")
    price: float = Field(..., gt=0, description="product price")
    sku: str = Field(..., min_length=1, max_length=100, description="stock keeping unit")
    stock_quantity: int = Field(0, ge=0, description="available stock quantity")
    category_id: Optional[UUID] = Field(None, description="category id")
    is_active: bool = Field(True, description="whether product is active")

    @field_validator("price")
    def validate_price(cls, v):
        return round(v, 2)
    
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="category name")
    slug: str = Field(..., min_length=1, max_length=100, description="url friendly slug")
    parent_id: Optional[UUID] = Field(None, description="parent category id")

class InventoryUpdateBase(BaseModel):
    quantity: int = Field(..., gt=0, description="quantity to update")
    reason: Optional[str] = Field(None, description="reason for update")
    