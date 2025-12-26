from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
import uuid
from typing import Optional, List

import schemas
import models
from core.database import get_db
from dependencies import get_current_user

router = APIRouter(prefix="/products", tags=["products"])

def get_product_or_404(db: Session, product_id: uuid.UUID) -> models.Products:
    product = db.query(models.Products).filter(models.Products.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    return product

@router.get("/", response_model=List[schemas.ProductResponse])
def list_products(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0, description="number of records to skip"),
    limit: int = Query(100, ge=1, le=100, description="number of records to return"),
    category_id: Optional[uuid.UUID] = None,
    in_stock: Optional[bool] = None,
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    search: Optional[str] = None
):
    query = db.query(models.Products).filter(models.Products.is_active == True)
    if category_id:
        query = query.filter(models.Products.category_id == category_id)
    if in_stock is not None:
        if in_stock:
            query = query.filter(models.Products.stock_quantity > 0)
        else:
            query = query.filter(models.Products.stock_quantity == 0)
    if min_price is not None:
        query = query.filter(models.Products.price >= min_price)
    if max_price is not None:
        query = query.filter(models.Products.price <= max_price)
    if search:
        query = query.filter(
            models.Products.name.ilike(f"%{search}%") |
            models.Products.description.ilike(f"%{search}%")
        )
    
    products = query.offset(skip).limit(limit).all()
    return products

@router.get("/{product_id}", response_model=schemas.ProductResponse)
def get_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db)
):
    product = get_product_or_404(db, product_id)
    return product

@router.post("/", response_model=schemas.ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    product_data: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    existing_product = db.query(models.Products).filter(
        models.Products.sku == product_data.sku
    ).first()
    
    if existing_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="product with this sku already exists"
        )
    
    db_product = models.Products(**product_data.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    
    return db_product

@router.put("/{product_id}", response_model=schemas.ProductResponse)
def update_product(
    product_id: uuid.UUID,
    product_data: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    product = get_product_or_404(db, product_id)
    
    if product_data.sku and product_data.sku != product.sku:
        existing = db.query(models.Products).filter(
            models.Products.sku == product_data.sku
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="product with this sku already exists"
            )
    
    update_data = product_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    
    db.commit()
    db.refresh(product)
    
    return product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    product = get_product_or_404(db, product_id)
    product.is_active = False
    db.commit()

    return None
    
@router.post("/{product_id}/stock", response_model=schemas.ProductResponse)
def update_stock(
    product_id: uuid.UUID,
    stock_update: schemas.InventoryUpdateBase,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    product = get_product_or_404(db, product_id)
    
    new_quantity = product.stock_quantity + stock_update.quantity
    
    if new_quantity < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"cannot reduce stock below 0. current: {product.stock_quantity}"
        )
    
    product.stock_quantity = new_quantity
    db.commit()
    db.refresh(product)
    
    return product
    
    return product