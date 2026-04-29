import os
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings"""

    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "dev")

    # API
    API_V1_PREFIX: str = "/api"
    PROJECT_NAME: str = "TaskFlow Service A"
    VERSION: str = "1.0.0"

    # Database
    DB_ENDPOINT: str = os.getenv("DB_ENDPOINT", "localhost")
    DB_PORT: int = int(os.getenv("DB_PORT", "5432"))
    DB_NAME: str = os.getenv("DB_NAME", "taskflow")
    DB_USER: Optional[str] = os.getenv("DB_USER")
    DB_PASSWORD: Optional[str] = os.getenv("DB_PASSWORD")
    DB_SECRET_ARN: Optional[str] = os.getenv("DB_SECRET_ARN")

    # AWS
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")
    USER_POOL_ID: str = os.getenv("USER_POOL_ID", "")
    FILES_BUCKET: str = os.getenv("FILES_BUCKET", "")

    # CORS
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
    ]

    # Sentry (optional)
    SENTRY_DSN: Optional[str] = os.getenv("SENTRY_DSN")

    # JWT
    JWT_ALGORITHM: str = "RS256"
    JWT_AUDIENCE: Optional[str] = None

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    @property
    def DATABASE_URL(self) -> str:
        """Construct database URL"""
        if self.DB_USER and self.DB_PASSWORD:
            return f"postgresql://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_ENDPOINT}:{self.DB_PORT}/{self.DB_NAME}"
        return f"postgresql://localhost:5432/{self.DB_NAME}"

    class Config:
        case_sensitive = True
        env_file = ".env"


settings = Settings()
