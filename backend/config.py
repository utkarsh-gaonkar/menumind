"""
config.py

Centralized application configuration. Loads all Azure service credentials
and endpoints from environment variables (optionally via a local .env file).
"""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # --- Azure Computer Vision (OCR / Read API) ---
    AZURE_VISION_KEY: str
    AZURE_VISION_ENDPOINT: str

    # --- Azure Translator ---
    AZURE_TRANSLATOR_KEY: str
    AZURE_TRANSLATOR_ENDPOINT: str
    AZURE_TRANSLATOR_REGION: str

    # --- Azure OpenAI ---
    AZURE_OPENAI_KEY: str
    AZURE_OPENAI_ENDPOINT: str
    AZURE_OPENAI_DEPLOYMENT: str
    AZURE_OPENAI_API_VERSION: str = "2024-08-01-preview"

    # --- Azure Speech ---
    AZURE_SPEECH_KEY: str
    AZURE_SPEECH_REGION: str

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """
    Returns a cached Settings instance so environment variables are parsed
    only once per process.
    """
    return Settings()


# Convenience module-level instance for simple imports: `from config import settings`
settings = get_settings()
