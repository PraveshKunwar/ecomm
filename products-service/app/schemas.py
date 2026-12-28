from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict
from typing import Optional, List, Any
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


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    price: Optional[float] = Field(None, gt=0)
    sku: Optional[str] = Field(None, min_length=1, max_length=100)
    stock_quantity: Optional[int] = Field(None, ge=0)
    category_id: Optional[UUID] = None
    is_active: Optional[bool] = None

    @field_validator("price")
    def validate_price(cls, v):
        if v is not None:
            return round(v, 2)
        return v


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    slug: Optional[str] = Field(None, min_length=1, max_length=100)
    parent_id: Optional[UUID] = None


class InventoryReserveRequest(InventoryUpdateBase):
    order_id: UUID = Field(..., description="order id for reservation")


class InventoryReleaseRequest(InventoryUpdateBase):
    order_id: UUID = Field(..., description="order id to release")
    reason: Optional[str] = Field(None, description="reason for release")


class CategoryInDB(CategoryBase):
    id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProductImageResponse(BaseModel):
    id: UUID
    product_id: UUID
    url: str
    alt_text: Optional[str]
    is_primary: bool
    display_order: int
    
    model_config = ConfigDict(from_attributes=True)


class ProductInDB(ProductBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
    reserved_quantity: int = Field(0, description="quantity reserved for orders")
    available_quantity: int = Field(0, description="available quantity (stock - reserved)")

    @model_validator(mode="wrap")
    @classmethod
    def compute_available(cls, data: Any, handler):
        obj = handler(data)
        stock = getattr(data, "stock_quantity", None)
        reserved = getattr(data, "reserved_quantity", None)
        if stock is None and isinstance(data, dict):
            stock = data.get("stock_quantity", obj.stock_quantity)
            reserved = data.get("reserved_quantity", obj.reserved_quantity)
        if stock is not None and reserved is not None:
            obj.available_quantity = int(stock) - int(reserved)
        return obj

    @property
    def is_in_stock(self) -> bool:
        return self.available_quantity > 0

    model_config = ConfigDict(from_attributes=True)


class ProductResponse(ProductInDB):
    category: Optional[CategoryInDB] = None
    images: List[ProductImageResponse] = []
    
    model_config = ConfigDict(from_attributes=True)


class CategoryWithProducts(CategoryInDB):
    products: List[ProductInDB] = []
    
    model_config = ConfigDict(from_attributes=True)


class ProductFilters(BaseModel):
    category_id: Optional[UUID] = None
    min_price: Optional[float] = Field(None, gt=0)
    max_price: Optional[float] = Field(None, gt=0)
    in_stock_only: bool = Field(False, description="only show products in stock")
    active_only: bool = Field(True, description="only show active products")
    search: Optional[str] = Field(None, min_length=1, description="search in name/description")
    
    @field_validator('max_price')
    def validate_price_range(cls, v, values):
        if v is not None and 'min_price' in values and values['min_price'] is not None:
            if v < values['min_price']:
                raise ValueError('max_price must be greater than min_price')
        return v


class PaginationParams(BaseModel):
    page: int = Field(1, ge=1, description="page number")
    page_size: int = Field(20, ge=1, le=100, description="items per page")
    order_by: str = Field("created_at", description="field to order by")
    order_direction: str = Field("desc", pattern="^(asc|desc)$", description="order direction")


class PaginatedResponse(BaseModel):
    items: List
    total: int
    page: int
    page_size: int
    total_pages: int


class ProductListResponse(PaginatedResponse):
    items: List[ProductResponse]


class InventoryUpdateResponse(BaseModel):
    product_id: UUID
    old_quantity: int
    new_quantity: int
    reserved_quantity: int
    available_quantity: int
    operation: str
    success: bool
    message: str


class InventoryAlert(BaseModel):
    product_id: UUID
    product_name: str
    current_stock: int
    threshold: int = Field(10, description="low stock threshold")
    is_low_stock: bool


class StockLevelResponse(BaseModel):
    product_id: UUID
    product_name: str
    sku: str
    total_stock: int
    reserved_stock: int
    available_stock: int
    status: str  # "in_stock", "low_stock", "out_of_stock"


class ErrorResponse(BaseModel):
    detail: str
    error_code: Optional[str] = None


class ValidationErrorDetail(BaseModel):
    loc: List[str]
    msg: str
    type: str


class ValidationErrorResponse(BaseModel):
    detail: List[ValidationErrorDetail]


class UserBase(BaseModel):
    id: UUID
    email: str
    is_admin: bool = False


class TokenData(BaseModel):
    user_id: Optional[str] = None


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: Optional[str] = None
    is_active: bool = True
    is_admin: bool = False
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)