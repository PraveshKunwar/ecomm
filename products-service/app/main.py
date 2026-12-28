from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from core.config import config
from core.database import Base, engine, SessionLocal
from pathlib import Path
from sqlalchemy import text

from routers import products, categories, inventory
from middleware.failure_injection import FailureInjectionMiddleware

app = FastAPI(
    title=config.PROJECT_NAME,
    debug=config.DEBUG
)

app.add_middleware(FailureInjectionMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # change in prod later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(categories.router)
app.include_router(inventory.router)

# Mount static files for uploads
uploads_dir = Path("uploads")
uploads_dir.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

INDEX_STATEMENTS = [
    "CREATE INDEX IF NOT EXISTS ix_products_category_id ON products (category_id)",
    "CREATE INDEX IF NOT EXISTS ix_products_is_active ON products (is_active)",
    "CREATE INDEX IF NOT EXISTS ix_products_active_category ON products (is_active, category_id)",
    "CREATE INDEX IF NOT EXISTS ix_product_images_product_id ON product_images (product_id)",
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
    return {"message": "Welcome to product services!"}
