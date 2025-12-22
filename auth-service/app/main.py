import os

from dotenv import load_dotenv
from fastapi import FastAPI

from app.core.config import Config

load_dotenv()
db_url = os.getenv("DATABASE_CONNECTION")
jwt_secret = os.getenv("JWT_SECRET")

if not db_url or not jwt_secret:
    print("error: missing env details")

config = Config(DATABASE_URL=db_url, JWT_SECRET=os.getenv("JWT_SECRET"))
app = FastAPI(title=config.PROJECT_NAME, debug=config.DEBUG)


@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}


@app.get("/")
async def root():
    return {"message": "Welcome to auth services!"}
