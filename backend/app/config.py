from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "AI-Tutor"
    DEBUG: bool = False
    
    # API Keys
    GOOGLE_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    
    # Database
    DATABASE_URL: str
    
    # Auth
    SECRET_KEY: str = "your-super-secret-key-for-saas"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # Google Play Billing
    GOOGLE_PLAY_PACKAGE_NAME: Optional[str] = None
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: Optional[str] = None # Path to JSON file
    
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

config = Settings()
