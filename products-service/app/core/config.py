import os

from pydantic_settings import BaseSettings
from pydantic_settings.main import SettingsConfigDict

class Config(BaseSettings):
    PROJECT_NAME: str = "products-service"
    DATABASE_URL: str | None
    DEBUG: bool = False

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


config = Config(
    DATABASE_URL=os.getenv("DATABASE_CONNECTION")
)