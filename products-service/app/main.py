from fastapi import FastAPI
from core.config import config

app = FastAPI(
    title=config.PROJECT_NAME,
    debug=config.DEBUG
)

@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}

@app.get("/")
async def root():
    return {"message": "Welcome to product services!"}
