import os

from pydantic_settings import BaseSettings
from pydantic_settings.main import SettingsConfigDict


class Config(BaseSettings):
    PROJECT_NAME: str = "orders-service"
    DATABASE_URL: str | None
    DEBUG: bool = False

    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"

    REDIS_URL: str = "redis://redis:6379"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


config = Config(
    DATABASE_URL=os.getenv("DATABASE_CONNECTION"),
    JWT_SECRET=os.getenv("JWT_SECRET", "")
)
