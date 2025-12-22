from pydantic_settings import BaseSettings
from pydantic_settings.main import SettingsConfigDict


class Config(BaseSettings):
    PROJECT_NAME: str = "auth-service"
    DATABASE_URL: str | None
    DEBUG: bool = False

    JWT_SECRET: str | None
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION: int = 30

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")
