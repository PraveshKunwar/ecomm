from fastapi import FastAPI
from core.config import config
from core.database import Base, engine

from routers import carts, orders, payments


app = FastAPI(
    title=config.PROJECT_NAME,
    debug=config.DEBUG
)

app.include_router(carts.router)
app.include_router(orders.router)
app.include_router(payments.router)

if config.DEBUG:
    Base.metadata.create_all(bind=engine)


@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}


@app.get("/")
async def root():
    return {"message": "Welcome to orders service!"}
