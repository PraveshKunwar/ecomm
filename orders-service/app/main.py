from fastapi import FastAPI
from core.config import config
from core.database import Base, engine, SessionLocal
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from routers import carts, orders, payments


app = FastAPI(
    title=config.PROJECT_NAME,
    debug=config.DEBUG
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # change in prod later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(carts.router)
app.include_router(orders.router)
app.include_router(payments.router)

INDEX_STATEMENTS = [
    "CREATE INDEX IF NOT EXISTS ix_orders_user_id ON orders (user_id)",
    "CREATE INDEX IF NOT EXISTS ix_orders_created_at ON orders (created_at DESC)",
    "CREATE INDEX IF NOT EXISTS ix_orders_user_created ON orders (user_id, created_at DESC)",
    "CREATE INDEX IF NOT EXISTS ix_order_items_order_id ON order_items (order_id)",
    "CREATE INDEX IF NOT EXISTS ix_payments_order_id ON payments (order_id)",
    "CREATE INDEX IF NOT EXISTS ix_carts_user_id ON carts (user_id)",
]


def ensure_indexes() -> None:
    db = SessionLocal()
    try:
        for stmt in INDEX_STATEMENTS:
            db.execute(text(stmt))
        db.commit()
    finally:
        db.close()


if config.DEBUG:
    Base.metadata.create_all(bind=engine)
    ensure_indexes()


@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}


@app.get("/")
async def root():
    return {"message": "Welcome to orders service!"}
