from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from core.config import config
from core.database import Base, engine

from routers import products, categories, inventory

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

app.include_router(products.router)
app.include_router(categories.router)
app.include_router(inventory.router)

if config.DEBUG:
    Base.metadata.create_all(bind=engine)

@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}

@app.get("/")
async def root():
    return {"message": "Welcome to product services!"}
