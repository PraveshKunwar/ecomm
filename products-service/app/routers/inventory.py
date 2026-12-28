from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import List
import os
import uuid

import schemas
import models
from core.database import get_db

router = APIRouter(prefix="/inventory", tags=["inventory"])


def _atomic_enabled() -> bool:
    return os.getenv("ATOMIC_INVENTORY", "true").lower() in ("1", "true", "yes")


def _inventory_response(
    db: Session, product_id: uuid.UUID, operation: str, message: str
) -> schemas.InventoryUpdateResponse:
    product = db.query(models.Products).filter(models.Products.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="products not found"
        )
    return schemas.InventoryUpdateResponse(
        product_id=product.id,
        old_quantity=product.stock_quantity,
        new_quantity=product.stock_quantity,
        reserved_quantity=product.reserved_quantity,
        available_quantity=product.stock_quantity - product.reserved_quantity,
        operation=operation,
        success=True,
        message=message,
    )


def _insert_reservation(
    db: Session, order_id: uuid.UUID, product_id: uuid.UUID, quantity: int, state: str
) -> bool:
    """Claim (order, product). Returns False if it was already claimed."""
    db.add(
        models.Reservations(
            order_id=order_id, product_id=product_id, quantity=quantity, status=state
        )
    )
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        return False
    return True


@router.post("/{product_id}/reserve", response_model=schemas.InventoryUpdateResponse)
async def reserve_stock(
    product_id: uuid.UUID,
    reserve_data: schemas.InventoryReserveRequest,
    db: Session = Depends(get_db),
):
    if _atomic_enabled():
        order_id, quantity = reserve_data.order_id, reserve_data.quantity
        message = f"Reserved {quantity} units for order {order_id}"

        if not _insert_reservation(db, order_id, product_id, quantity, "reserved"):
            existing = db.get(models.Reservations, (order_id, product_id))
            if existing.status != "reserved" or existing.quantity != quantity:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="reservation was already released or has a different quantity",
                )
            return _inventory_response(db, product_id, "reserve", message)

        # Atomic conditional update — prevents overselling under concurrency
        result = db.execute(
            update(models.Products)
            .where(
                models.Products.id == product_id,
                models.Products.is_active == True,
                models.Products.stock_quantity - models.Products.reserved_quantity
                >= quantity,
            )
            .values(reserved_quantity=models.Products.reserved_quantity + quantity)
            .execution_options(synchronize_session=False)
        )
        if result.rowcount == 0:
            db.rollback()  # also drops the claim
            product = (
                db.query(models.Products)
                .filter(models.Products.id == product_id, models.Products.is_active == True)
                .first()
            )
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="products not found",
                )
            available = product.stock_quantity - product.reserved_quantity
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"not enough stock available. available: {available}, "
                    f"Requested: {quantity}"
                ),
            )
        db.commit()
        return _inventory_response(db, product_id, "reserve", message)

    # Legacy racey path (read-modify-write) — kept for before/after comparison.
    # Under multiple uvicorn workers this TOCTOU window oversells; the sleep
    # widens the race so it is reproducible without fabricating results.
    import time

    product = (
        db.query(models.Products)
        .filter(models.Products.id == product_id, models.Products.is_active == True)
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="products not found",
        )

    available_stock = product.stock_quantity - product.reserved_quantity

    if reserve_data.quantity > available_stock:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"not enough stock available. available: {available_stock}, "
                f"Requested: {reserve_data.quantity}"
            ),
        )

    time.sleep(0.05)  # intentional race window for concurrency demo only

    product.reserved_quantity += reserve_data.quantity
    db.commit()
    db.refresh(product)

    return schemas.InventoryUpdateResponse(
        product_id=product.id,
        old_quantity=product.stock_quantity,
        new_quantity=product.stock_quantity,
        reserved_quantity=product.reserved_quantity,
        available_quantity=product.stock_quantity - product.reserved_quantity,
        operation="reserve",
        success=True,
        message=f"Reserved {reserve_data.quantity} units for order {reserve_data.order_id}",
    )


@router.post("/{product_id}/release", response_model=schemas.InventoryUpdateResponse)
async def release_stock(
    product_id: uuid.UUID,
    release_data: schemas.InventoryReleaseRequest,
    db: Session = Depends(get_db),
):
    if _atomic_enabled():
        order_id = release_data.order_id
        message = f"Released reservation for order {order_id}"

        # A release with no reservation leaves a "released" marker, so a reserve
        # that is still in flight (e.g. after a timeout) cannot take stock later.
        if _insert_reservation(db, order_id, product_id, release_data.quantity, "released"):
            db.commit()
            return _inventory_response(db, product_id, "release", message)

        # Only the request that flips the status gives the stock back
        flipped = db.execute(
            update(models.Reservations)
            .where(
                models.Reservations.order_id == order_id,
                models.Reservations.product_id == product_id,
                models.Reservations.status == "reserved",
            )
            .values(status="released")
            .execution_options(synchronize_session=False)
        )
        if flipped.rowcount:
            quantity = db.get(models.Reservations, (order_id, product_id)).quantity
            db.execute(
                update(models.Products)
                .where(models.Products.id == product_id)
                .values(reserved_quantity=models.Products.reserved_quantity - quantity)
                .execution_options(synchronize_session=False)
            )
        db.commit()
        return _inventory_response(db, product_id, "release", message)

    product = (
        db.query(models.Products)
        .filter(models.Products.id == product_id, models.Products.is_active == True)
        .first()
    )

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="products not found",
        )
    if release_data.quantity > product.reserved_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"cannot release more than reserved. reserved: {product.reserved_quantity}, "
                f"Requested: {release_data.quantity}"
            ),
        )

    product.reserved_quantity -= release_data.quantity
    db.commit()
    db.refresh(product)

    return schemas.InventoryUpdateResponse(
        product_id=product.id,
        old_quantity=product.stock_quantity,
        new_quantity=product.stock_quantity,
        reserved_quantity=product.reserved_quantity,
        available_quantity=product.stock_quantity - product.reserved_quantity,
        operation="release",
        success=True,
        message=f"Released {release_data.quantity} units from order {release_data.order_id}",
    )


@router.get("/low-stock", response_model=List[schemas.InventoryAlert])
async def get_low_stock(
    db: Session = Depends(get_db),
    threshold: int = 10,
):
    products = (
        db.query(models.Products)
        .filter(
            models.Products.is_active == True,
            models.Products.stock_quantity - models.Products.reserved_quantity
            <= threshold,
        )
        .all()
    )

    alerts = []
    for product in products:
        available = product.stock_quantity - product.reserved_quantity
        alerts.append(
            schemas.InventoryAlert(
                product_id=product.id,
                product_name=product.name,
                current_stock=available,
                threshold=threshold,
                is_low_stock=available <= threshold,
            )
        )

    return alerts
