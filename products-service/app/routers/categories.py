from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, List
import uuid

import schemas
import models
from core.database import get_db
from dependencies import get_current_user

router = APIRouter(prefix="/categories", tags=["categories"])

def get_category_or_404(db: Session, category_id: uuid.UUID) -> models.Categories:
    category = db.query(models.Categories).filter(models.Categories.id == category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="category not found"
        )
    return category

@router.get("/", response_model=List[schemas.CategoryInDB])
async def list_categories(
    db: Session = Depends(get_db),
    parent_id: Optional[uuid.UUID] = None
):
    query = db.query(models.Categories)
    
    if parent_id is None:
        query = query.filter(models.Categories.parent_id.is_(None))
    elif parent_id == "all":
        pass
    else:
        query = query.filter(models.Categories.parent_id == parent_id)
    
    categories = query.all()
    return categories

@router.get("/{category_id}", response_model=schemas.CategoryInDB)
async def get_category(
    category_id: uuid.UUID,
    db: Session = Depends(get_db)
):
    category = get_category_or_404(db, category_id)
    return category

@router.post("/", response_model=schemas.CategoryInDB, status_code=status.HTTP_201_CREATED)
async def create_category(
    category_data: schemas.CategoryCreate,
    db: Session = Depends(get_db),
    current_user: schemas.UserResponse = Depends(get_current_user)
):
    existing_category = db.query(models.Categories).filter(
        models.Categories.slug == category_data.slug
    ).first()
    
    if existing_category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="category with this slug already exists"
        )
    
    if category_data.parent_id:
        parent = db.query(models.Categories).filter(
            models.Categories.id == category_data.parent_id
        ).first()
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="parent category not found"
            )
    
    db_category = models.Categories(**category_data.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    
    return db_category

@router.get("/{category_id}/products", response_model=List[schemas.ProductResponse])
async def get_category_products(
    category_id: uuid.UUID,
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100)
):
    category = get_category_or_404(db, category_id)
    
    products = db.query(models.Products).filter(
        models.Products.category_id == category_id,
        models.Products.is_active == True
    ).offset(skip).limit(limit).all()
    
    return products