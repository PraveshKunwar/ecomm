from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
import uuid
from typing import List, Optional
from datetime import datetime

import schemas
import models
from core.database import get_db
from dependencies import get_current_user


router = APIRouter(prefix="/orders", tags=["orders"])


def generate_order_number() -> str:
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    random_suffix = str(uuid.uuid4())[:8].upper()
    return f"ORD-{timestamp}-{random_suffix}"


@router.get("/", response_model=List[schemas.OrderResponse])
async def list_orders(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    status: Optional[str] = None,
    user_id: Optional[uuid.UUID] = None,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    query = db.query(models.Order)
    
    if not current_user.is_admin:
        query = query.filter(models.Order.user_id == current_user.id)
    elif user_id:
        query = query.filter(models.Order.user_id == user_id)
    
    if status:
        query = query.filter(models.Order.status == status)
    
    query = query.order_by(models.Order.created_at.desc())
    
    orders = query.offset(skip).limit(limit).all()
    
    result = []
    for order in orders:
        order_items = db.query(models.OrderItems).filter(
            models.OrderItems.order_id == order.id
        ).all()
        
        result.append(schemas.OrderResponse(
            id=order.id,
            user_id=order.user_id,
            order_number=order.order_number,
            total_amount=float(order.total_amount),
            status=order.status,
            shipping_address=order.shipping_address,
            payment_method=order.payment_method,
            payment_status=order.payment_status,
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=[
                schemas.OrderItemResponse(
                    id=item.id,
                    order_id=item.order_id,
                    product_id=item.product_id,
                    product_name=item.product_name,
                    quantity=item.quantity,
                    unit_price=float(item.unit_price)
                )
                for item in order_items
            ]
        ))
    
    return result


@router.post("/", response_model=schemas.OrderResponse, status_code=status.HTTP_201_CREATED)
async def create_order(
    order_data: schemas.OrderCreate,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    cart = db.query(models.Carts).filter(models.Carts.id == order_data.cart_id).first()
    
    if not cart or not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="cart is empty or not found"
        )
    
    import httpx
    import os
    
    products_service_url = os.getenv("PRODUCTS_SERVICE_URL", "http://products-service:8000")
    
    total_amount = 0
    enriched_items = []
    
    for item in cart.items:
        product_id = item.get("product_id")
        quantity = item.get("quantity", 0)
        unit_price = item.get("unit_price")
        product_name = item.get("product_name", "Unknown Product")
        
        if not unit_price:
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.get(f"{products_service_url}/products/{product_id}")
                    if response.status_code == 200:
                        product_data = response.json()
                        unit_price = float(product_data.get("price", 0))
                        product_name = product_data.get("name", "Unknown Product")
            except Exception:
                pass
        
        if not unit_price:
            unit_price = 0
        
        enriched_items.append({
            "product_id": product_id,
            "quantity": quantity,
            "unit_price": unit_price,
            "product_name": product_name
        })
        total_amount += quantity * unit_price
    
    order = models.Order(
        user_id=current_user.id,
        order_number=generate_order_number(),
        total_amount=total_amount,
        status="pending",
        shipping_address=order_data.shipping_address.model_dump(),
        payment_method=order_data.payment_method,
        payment_status="pending"
    )
    
    db.add(order)
    db.commit()
    db.refresh(order)
    
    order_items = []
    for item in enriched_items:
        order_item = models.OrderItems(
            order_id=order.id,
            product_id=uuid.UUID(item.get("product_id")),
            product_name=item.get("product_name", "Unknown Product"),
            quantity=item.get("quantity"),
            unit_price=item.get("unit_price")
        )
        db.add(order_item)
        order_items.append(order_item)
    
    cart.items = []
    db.commit()
    
    for item in order_items:
        db.refresh(item)
    
    return schemas.OrderResponse(
        id=order.id,
        user_id=order.user_id,
        order_number=order.order_number,
        total_amount=float(order.total_amount),
        status=order.status,
        shipping_address=order.shipping_address,
        payment_method=order.payment_method,
        payment_status=order.payment_status,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[
            schemas.OrderItemResponse(
                id=item.id,
                order_id=item.order_id,
                product_id=item.product_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=float(item.unit_price)
            )
            for item in order_items
        ]
    )


@router.get("/{order_id}", response_model=schemas.OrderResponse)
async def get_order(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    order = db.query(models.Order).filter(
        models.Order.id == order_id,
        models.Order.user_id == current_user.id
    ).first()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="order not found"
        )
    
    order_items = db.query(models.OrderItems).filter(
        models.OrderItems.order_id == order_id
    ).all()
    
    return schemas.OrderResponse(
        id=order.id,
        user_id=order.user_id,
        order_number=order.order_number,
        total_amount=float(order.total_amount),
        status=order.status,
        shipping_address=order.shipping_address,
        payment_method=order.payment_method,
        payment_status=order.payment_status,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[
            schemas.OrderItemResponse(
                id=item.id,
                order_id=item.order_id,
                product_id=item.product_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=float(item.unit_price)
            )
            for item in order_items
        ]
    )


@router.get("/users/{user_id}/orders", response_model=List[schemas.OrderResponse])
async def list_user_orders(
    user_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    if current_user.id != user_id and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="not authorized to view these orders"
        )
    
    orders = db.query(models.Order).filter(
        models.Order.user_id == user_id
    ).all()
    
    result = []
    for order in orders:
        order_items = db.query(models.OrderItems).filter(
            models.OrderItems.order_id == order.id
        ).all()
        
        result.append(schemas.OrderResponse(
            id=order.id,
            user_id=order.user_id,
            order_number=order.order_number,
            total_amount=float(order.total_amount),
            status=order.status,
            shipping_address=order.shipping_address,
            payment_method=order.payment_method,
            payment_status=order.payment_status,
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=[
                schemas.OrderItemResponse(
                    id=item.id,
                    order_id=item.order_id,
                    product_id=item.product_id,
                    product_name=item.product_name,
                    quantity=item.quantity,
                    unit_price=float(item.unit_price)
                )
                for item in order_items
            ]
        ))
    
    return result


@router.patch("/{order_id}", response_model=schemas.OrderResponse)
async def update_order_status(
    order_id: uuid.UUID,
    order_update: schemas.OrderUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="only admins can update order status"
        )
    
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="order not found"
        )
    
    if order_update.status:
        order.status = order_update.status
    if order_update.payment_status:
        order.payment_status = order_update.payment_status
    
    db.commit()
    db.refresh(order)
    
    order_items = db.query(models.OrderItems).filter(
        models.OrderItems.order_id == order_id
    ).all()
    
    return schemas.OrderResponse(
        id=order.id,
        user_id=order.user_id,
        order_number=order.order_number,
        total_amount=float(order.total_amount),
        status=order.status,
        shipping_address=order.shipping_address,
        payment_method=order.payment_method,
        payment_status=order.payment_status,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[
            schemas.OrderItemResponse(
                id=item.id,
                order_id=item.order_id,
                product_id=item.product_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=float(item.unit_price)
            )
            for item in order_items
        ]
    )
