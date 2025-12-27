from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, List
import uuid

import schemas
import models
from core.database import get_db

router = APIRouter(prefix="/inventory", tags=["inventory"])

@router.post("/{product_id}/reserve", response_model=schemas.InventoryUpdateResponse)
async def reserve_stock(
    product_id: uuid.UUID,
    reserve_data: schemas.InventoryReserveRequest,
    db: Session = Depends(get_db)
):

    product = db.query(models.Products).filter(
        models.Products.id == product_id,
        models.Products.is_active == True
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="products not found"
        )
    
    available_stock = product.stock_quantity - product.reserved_quantity
    
    if reserve_data.quantity > available_stock:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"not enough stock available. available: {available_stock}, Requested: {reserve_data.quantity}"
        )
    
    product.reserved_quantity += reserve_data.quantity
    db.commit()
    db.refresh(product)
    
    return schemas.InventoryUpdateResponse(
        product_id=product.id,
        old_quantity=product.stock_quantity - reserve_data.quantity,
        new_quantity=product.stock_quantity,
        reserved_quantity=product.reserved_quantity,
        available_quantity=product.stock_quantity - product.reserved_quantity,
        operation="reserve",
        success=True,
        message=f"Reserved {reserve_data.quantity} units for order {reserve_data.order_id}"
    )


@router.post("/{product_id}/release", response_model=schemas.InventoryUpdateResponse)
async def release_stock(
    product_id: uuid.UUID,
    release_data: schemas.InventoryReleaseRequest,
    db: Session = Depends(get_db)
):
    product = db.query(models.Products).filter(
        models.Products.id == product_id,
        models.Products.is_active == True
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="products not found"
        )
    if release_data.quantity > product.reserved_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"cannot release more than reserved. reserved: {product.reserved_quantity}, Requested: {release_data.quantity}"
        )
    
    product.reserved_quantity -= release_data.quantity
    db.commit()
    db.refresh(product)
    
    return schemas.InventoryUpdateResponse(
        product_id=product.id,
        old_quantity=product.stock_quantity + release_data.quantity,
        new_quantity=product.stock_quantity,
        reserved_quantity=product.reserved_quantity,
        available_quantity=product.stock_quantity - product.reserved_quantity,
        operation="release",
        success=True,
        message=f"Released {release_data.quantity} units from order {release_data.order_id}"
    )


@router.get("/low-stock", response_model=List[schemas.InventoryAlert])
async def get_low_stock(
    db: Session = Depends(get_db),
    threshold: int = 10
):
    products = db.query(models.Products).filter(
        models.Products.is_active == True,
        models.Products.stock_quantity - models.Products.reserved_quantity <= threshold
    ).all()
    
    alerts = []
    for product in products:
        available = product.stock_quantity - product.reserved_quantity
        alerts.append(schemas.InventoryAlert(
            product_id=product.id,
            product_name=product.name,
            current_stock=available,
            threshold=threshold,
            is_low_stock=available <= threshold
        ))
    
    return alerts