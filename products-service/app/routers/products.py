from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy.orm import joinedload
import uuid
from typing import Optional, List
import os
import shutil
from pathlib import Path

import schemas
import models
from core.database import get_db
from dependencies import get_current_user

router = APIRouter(prefix="/products", tags=["products"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

def get_product_or_404(db: Session, product_id: uuid.UUID) -> models.Products:
    product = db.query(models.Products).filter(models.Products.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    return product

@router.get("/", response_model=List[schemas.ProductResponse])
async def list_products(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0, description="number of records to skip"),
    limit: int = Query(100, ge=1, le=100, description="number of records to return"),
    category_id: Optional[uuid.UUID] = None,
    in_stock: Optional[bool] = None,
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    search: Optional[str] = None
):
    query = db.query(models.Products).options(
        joinedload(models.Products.category),
        joinedload(models.Products.images)
    ).filter(models.Products.is_active == True)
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
async def get_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db)
):
    product = db.query(models.Products).options(
        joinedload(models.Products.category),
        joinedload(models.Products.images)
    ).filter(models.Products.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    return product

@router.post("/", response_model=schemas.ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    name: str = Form(...),
    description: Optional[str] = Form(None),
    price: float = Form(..., gt=0),
    sku: str = Form(...),
    stock_quantity: int = Form(0, ge=0),
    category_id: Optional[str] = Form(None),
    is_active: bool = Form(True),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    existing_product = db.query(models.Products).filter(
        models.Products.sku == sku
    ).first()
    
    if existing_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="product with this sku already exists"
        )
    
    product_data = {
        "name": name,
        "description": description,
        "price": round(price, 2),
        "sku": sku,
        "stock_quantity": stock_quantity,
        "is_active": is_active,
    }
    
    if category_id:
        try:
            product_data["category_id"] = uuid.UUID(category_id)
        except ValueError:
            pass
    
    db_product = models.Products(**product_data)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    
    if image and image.filename:
        file_ext = Path(image.filename).suffix.lower()
        if file_ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        contents = await image.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File size exceeds 5MB limit"
            )
        
        file_name = f"{db_product.id}_{uuid.uuid4()}{file_ext}"
        file_path = UPLOAD_DIR / file_name
        
        with open(file_path, "wb") as buffer:
            buffer.write(contents)
        
        image_url = f"/uploads/{file_name}"
        db_image = models.ProductImages(
            product_id=db_product.id,
            url=image_url,
            is_primary=True,
            display_order=0
        )
        db.add(db_image)
        db.commit()
    
    db.refresh(db_product)
    product = db.query(models.Products).options(
        joinedload(models.Products.category),
        joinedload(models.Products.images)
    ).filter(models.Products.id == db_product.id).first()
    
    return product

@router.put("/{product_id}", response_model=schemas.ProductResponse)
async def update_product(
    product_id: uuid.UUID,
    name: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    price: Optional[float] = Form(None, gt=0),
    sku: Optional[str] = Form(None),
    stock_quantity: Optional[int] = Form(None, ge=0),
    category_id: Optional[str] = Form(None),
    is_active: Optional[bool] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    product = get_product_or_404(db, product_id)
    
    if sku and sku != product.sku:
        existing = db.query(models.Products).filter(
            models.Products.sku == sku
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="product with this sku already exists"
            )
    
    if name is not None:
        product.name = name
    if description is not None:
        product.description = description
    if price is not None:
        product.price = round(price, 2)
    if sku is not None:
        product.sku = sku
    if stock_quantity is not None:
        product.stock_quantity = stock_quantity
    if category_id is not None:
        try:
            product.category_id = uuid.UUID(category_id) if category_id else None
        except ValueError:
            pass
    if is_active is not None:
        product.is_active = is_active
    
    db.commit()
    
    if image and image.filename:
        old_image = db.query(models.ProductImages).filter(
            models.ProductImages.product_id == product_id,
            models.ProductImages.is_primary == True
        ).first()
        
        if old_image:
            # Delete file
            old_file_path = UPLOAD_DIR / old_image.url.split("/")[-1]
            if old_file_path.exists():
                old_file_path.unlink()
            db.delete(old_image)
        
        file_ext = Path(image.filename).suffix.lower()
        if file_ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
            )
        
        contents = await image.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File size exceeds 5MB limit"
            )
        
        file_name = f"{product_id}_{uuid.uuid4()}{file_ext}"
        file_path = UPLOAD_DIR / file_name
        
        with open(file_path, "wb") as buffer:
            buffer.write(contents)
        
        image_url = f"/uploads/{file_name}"
        db_image = models.ProductImages(
            product_id=product_id,
            url=image_url,
            is_primary=True,
            display_order=0
        )
        db.add(db_image)
        db.commit()
    
    db.refresh(product)
    updated_product = db.query(models.Products).options(
        joinedload(models.Products.category),
        joinedload(models.Products.images)
    ).filter(models.Products.id == product_id).first()
    
    return updated_product

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    product = get_product_or_404(db, product_id)
    product.is_active = False
    db.commit()

    return None
    
@router.post("/{product_id}/stock", response_model=schemas.ProductResponse)
async def update_stock(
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

@router.get("/uploads/{filename}")
async def get_uploaded_image(filename: str):
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found"
        )
    return FileResponse(file_path)