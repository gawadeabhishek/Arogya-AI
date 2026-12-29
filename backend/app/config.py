import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    PROJECT_NAME: str = "ArogyaAI API"
    VERSION: str = "1.1.0"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017").strip()
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "arogya_ai").strip()
    MONGODB_SEED_ON_EMPTY: bool = os.getenv("MONGODB_SEED_ON_EMPTY", "true").lower() in (
        "1",
        "true",
        "yes",
    )
    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY",
        "arogya-ai-dev-secret-change-in-production-2026",
    ).strip()
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = int(os.getenv("JWT_EXPIRE_HOURS", "24"))
    WHATSAPP_PROVIDER: str = os.getenv("WHATSAPP_PROVIDER", "none").strip().lower()
    SCHEDULER_DAILY_HOUR: int = int(os.getenv("SCHEDULER_DAILY_HOUR", "9"))
    SCHEDULER_DAILY_MINUTE: int = int(os.getenv("SCHEDULER_DAILY_MINUTE", "0"))
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads").strip()
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
        ).split(",")
        if origin.strip()
    ]

    @property
    def gemini_configured(self) -> bool:
        return bool(self.GEMINI_API_KEY and len(self.GEMINI_API_KEY) > 10)


settings = Settings()
