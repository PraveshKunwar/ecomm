from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import uuid
import random
import string

import schemas
import models
from core.database import get_db
from dependencies import get_current_user


router = APIRouter(prefix="/payments", tags=["payments"])


def generate_transaction_id() -> str:
    return "TXN-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=16))


@router.post("/{order_id}/process", response_model=schemas.PaymentResponse)
async def process_payment(
    order_id: uuid.UUID,
    payment_data: schemas.PaymentRequest,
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
            detail="Order not found"
        )
    
    if order.payment_status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="order has already been paid"
        )
    
    success = random.choice([True, True, True, False])
    
    if success:
        order.payment_status = "completed"
        order.status = "confirmed"
        transaction_id = generate_transaction_id()
        message = "payment processed successfully"
    else:
        order.payment_status = "failed"
        transaction_id = ""
        message = "payment failed. Please try again"
    
    db.commit()
    
    return schemas.PaymentResponse(
        order_id=order.id,
        payment_status=order.payment_status,
        transaction_id=transaction_id,
        success=success,
        message=message
    )


@router.get("/{order_id}/status", response_model=schemas.PaymentResponse)
async def get_payment_status(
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
    
    return schemas.PaymentResponse(
        order_id=order.id,
        payment_status=order.payment_status,
        transaction_id="",
        success=order.payment_status == "completed",
        message=f"Payment status: {order.payment_status}"
    )
