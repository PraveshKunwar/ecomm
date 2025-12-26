from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import UUID


class CartItemBase(BaseModel):
    product_id: UUID
    product_name: str
    quantity: int = Field(..., gt=0, le=100)
    unit_price: float = Field(..., gt=0)


class CartItemCreate(CartItemBase):
    pass


class CartItemResponse(CartItemBase):
    total_price: float
    in_stock: bool = True
    available_quantity: int = 0

    model_config = ConfigDict(from_attributes=True)


class CartBase(BaseModel):
    items: List[CartItemResponse] = []


class CartResponse(BaseModel):
    id: UUID
    user_id: Optional[UUID] = None
    session_id: Optional[str] = None
    items: List[Dict[str, Any]] = []
    total_amount: float = 0
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class AddToCartRequest(BaseModel):
    product_id: UUID
    quantity: int = Field(..., gt=0)


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(..., gt=0)


class ShippingAddress(BaseModel):
    street: str
    city: str
    state: str
    postal_code: str
    country: str


class OrderItemBase(BaseModel):
    product_id: UUID
    product_name: str
    quantity: int
    unit_price: float


class OrderItemResponse(OrderItemBase):
    id: UUID
    order_id: UUID
    
    model_config = ConfigDict(from_attributes=True)


class OrderBase(BaseModel):
    shipping_address: ShippingAddress
    payment_method: str


class OrderCreate(OrderBase):
    cart_id: UUID


class OrderResponse(BaseModel):
    id: UUID
    user_id: UUID
    order_number: str
    total_amount: float
    status: str
    shipping_address: Dict[str, Any]
    payment_method: str
    payment_status: str
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemResponse] = []
    
    model_config = ConfigDict(from_attributes=True)


class OrderUpdate(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None


class PaymentRequest(BaseModel):
    order_id: UUID
    payment_method: str = Field(..., description="credit_card, debit_card, paypal")
    card_number: Optional[str] = Field(None, min_length=16, max_length=16)
    cvv: Optional[str] = Field(None, min_length=3, max_length=4)


class PaymentResponse(BaseModel):
    order_id: UUID
    payment_status: str
    transaction_id: str
    success: bool
    message: str


class UserResponse(BaseModel):
    id: UUID
    email: str
    full_name: Optional[str] = None
    is_active: bool = True
    is_admin: bool = False
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)
