from typing import Optional, Any
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, model_validator

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra="ignore"
    )

    PROJECT_NAME: str = "OpsPilot AI"
    PROJECT_DESCRIPTION: str = "An AI-powered customer support and operations assistant foundation."
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "dev"
    API_STR: str = "/api/v1"
    
    # Postgres
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "password"
    POSTGRES_DB: str = "opspilot"
    DATABASE_URL: Optional[str] = Field(None, alias="DATABASE_URL")

    @model_validator(mode="after")
    def assemble_db_url(self) -> "Settings":
        if not self.DATABASE_URL:
            print("\n" + "="*80)
            print("  DATABASE CONFIGURATION NOTICE")
            print("="*80)
            print("  DATABASE_URL not found in .env. Falling back to local defaults.")
            print(f"  Target: postgresql://{self.POSTGRES_USER}:****@{self.POSTGRES_SERVER}/{self.POSTGRES_DB}")
            print("\n  FIX: Create a .env file in the project root with:")
            print(f"  DATABASE_URL=postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}/{self.POSTGRES_DB}")
            print("="*80 + "\n")
            
            self.DATABASE_URL = f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}/{self.POSTGRES_DB}"
        return self

    # RAG Settings
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    VECTOR_DIMENSION: int = 384
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 50
    RAG_SIMILARITY_THRESHOLD: float = 0.25

    # Groq LLM Settings
    GROQ_API_KEY: Optional[str] = None
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    # n8n Webhook Settings
    N8N_TICKET_WEBHOOK_URL: Optional[str] = None

    # Auth
    SECRET_KEY: str = "secret-key-for-development-only"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 1 week

settings = Settings()
