import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Union
from pydantic import AnyHttpUrl, validator

class Settings(BaseSettings):
    PROJECT_NAME: str = "NEUZEN AI HRMS"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "neuzen_ai_hrms_super_secret_jwt_key_2026_production_quality"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database configuration
    # Default to local SQLite if PostgreSQL is not specified in environment
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./neuzen_hrms.db"
    )
    
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()
