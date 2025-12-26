from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from models import User
from schemas import UserResponse, UserUpdate
from dependencies import get_current_user
from core.database import get_db

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

@router.patch("/me", response_model=UserResponse)
async def update_user_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if user_update.full_name is not None:
        current_user.full_name = user_update.full_name
    if user_update.email is not None:
        current_user.email = user_update.email
    
    db.commit()
    db.refresh(current_user)
    return current_user