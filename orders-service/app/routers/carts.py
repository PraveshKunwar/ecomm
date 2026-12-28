from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
import uuid
from typing import Optional

import schemas
import models
from core.database import get_db
from dependencies import get_current_user


router = APIRouter(prefix="/carts", tags=["carts"])


@router.get("/{cart_id}", response_model=schemas.CartResponse)
async def get_cart(
    cart_id: uuid.UUID,
    db: Session = Depends(get_db)
):
    cart = db.query(models.Carts).filter(models.Carts.id == cart_id).first()
    
    if not cart:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="carts not found"
        )
    
    total_amount = sum(
        item.get("quantity", 0) * item.get("unit_price", 0)
        for item in cart.items
    ) if cart.items else 0
    
    return schemas.CartResponse(
        id=cart.id,
        user_id=cart.user_id,
        session_id=cart.session_id,
        items=cart.items or [],
        total_amount=total_amount,
        created_at=cart.created_at,
        updated_at=cart.updated_at
    )


@router.post("/{cart_id}/items", response_model=schemas.CartResponse, status_code=status.HTTP_201_CREATED)
async def add_to_cart(
    cart_id: uuid.UUID,
    item_data: schemas.AddToCartRequest,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    cart = db.query(models.Carts).filter(models.Carts.id == cart_id).with_for_update().first()
    
    if not cart:
        cart = models.Carts(
            id=cart_id,
            user_id=current_user.id,
            items=[]
        )
        db.add(cart)
    
    # Copy into a new list so SQLAlchemy detects JSON mutation
    items = list(cart.items or [])

    existing_item = None
    for item in items:
        if item.get("product_id") == str(item_data.product_id):
            existing_item = item
            break

    if existing_item:
        existing_item = {**existing_item, "quantity": existing_item["quantity"] + item_data.quantity}
        items = [
            existing_item if i.get("product_id") == str(item_data.product_id) else i
            for i in items
        ]
    else:
        items.append({
            "product_id": str(item_data.product_id),
            "quantity": item_data.quantity
        })

    cart.items = items
    flag_modified(cart, "items")
    db.commit()
    db.refresh(cart)
    
    total_amount = sum(
        item.get("quantity", 0) * item.get("unit_price", 0)
        for item in cart.items
    ) if cart.items else 0
    
    return schemas.CartResponse(
        id=cart.id,
        user_id=cart.user_id,
        session_id=cart.session_id,
        items=cart.items,
        total_amount=total_amount,
        created_at=cart.created_at,
        updated_at=cart.updated_at
    )


@router.delete("/{cart_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_from_cart(
    cart_id: uuid.UUID,
    item_id: str,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    cart = db.query(models.Carts).filter(models.Carts.id == cart_id).with_for_update().first()
    
    if not cart:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Carts not found"
        )
    
    items = list(cart.items or [])
    cart.items = [item for item in items if item.get("product_id") != item_id]
    flag_modified(cart, "items")
    db.commit()
    return None


@router.delete("/{cart_id}", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart(
    cart_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    cart = db.query(models.Carts).filter(models.Carts.id == cart_id).with_for_update().first()
    
    if not cart:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="carts not found"
        )
    
    cart.items = []
    flag_modified(cart, "items")
    db.commit()
    return None
