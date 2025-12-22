from dotenv import load_dotenv
from fastapi import FastAPI

from app.core.config import config
from app.core.logger import get_logger, setup_logging

load_dotenv()
setup_logging()

logger = get_logger(__name__)
app = FastAPI(title=config.PROJECT_NAME, debug=config.DEBUG)


@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}


@app.get("/")
async def root():
    logger.debug("welcome to the root endpoint!")
    return {"message": "Welcome to auth services!"}
