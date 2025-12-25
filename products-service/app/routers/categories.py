from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from core.database import get_db
from .. import schemas, models

router = APIRouter(prefix="/categories", tags=["categories"])