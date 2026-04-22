# ============================================================================
# ML TRAINING SERVICE CONFIGURATION
# ============================================================================

from pydantic_settings import BaseSettings
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
ROOT_ENV_FILE = BASE_DIR.parent.parent / ".env"


class Settings(BaseSettings):
    # Service
    HOST: str = "0.0.0.0"
    PORT: int = 8100
    LOG_LEVEL: str = "info"

    # MongoDB
    MONGODB_URI: str = ""
    MONGODB_DATABASE: str = "test"

    # Redis
    REDIS_URL: str = ""

    # Embedding model (runs locally — no API key needed)
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384
    EMBEDDING_DEVICE: str = "auto"  # auto | cpu | cuda
    USE_GPU: bool = True

    # Training parameters
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 64
    MAX_CHUNKS_PER_DOC: int = 2000
    TRAINING_BATCH_SIZE: int = 64
    INDEX_NPROBE: int = 10

    # File storage
    MODEL_DIR: Path = BASE_DIR / "models"
    UPLOAD_DIR: Path = BASE_DIR / "uploads"

    # Node API callback
    API_CALLBACK_URL: str = "http://localhost:5000/api/v1"

    class Config:
        env_file = str(ROOT_ENV_FILE)
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()

# Ensure directories exist
settings.MODEL_DIR.mkdir(parents=True, exist_ok=True)
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
