from dotenv import load_dotenv
from fastapi import FastAPI

from core.config import config
from core.logger import get_logger, setup_logging
from core.database import Base, engine

from routers import auth, users


load_dotenv()
setup_logging()

logger = get_logger(__name__)

app = FastAPI(title=config.PROJECT_NAME, debug=config.DEBUG)

app.include_router(auth.router)
app.include_router(users.router)

if config.DEBUG:
    Base.metadata.create_all(bind=engine)

@app.get("/health")
async def health():
    return {"status": "ok!", "name": config.PROJECT_NAME}


@app.get("/")
async def root():
    logger.debug("welcome to the root endpoint!")
    return {"message": "Welcome to auth services!"}
