"""Core configuration settings."""
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    edux_env: str = Field(default="development", alias="EDUX_ENV")
    admin_bootstrap_password: str = Field(
        default="AdminEduX123!", alias="EDUX_ADMIN_BOOTSTRAP_PASSWORD"
    )
    admin_signup_code: str = Field(default="", alias="EDUX_ADMIN_SIGNUP_CODE")
    api_host: str = Field(default="0.0.0.0", alias="EDUX_API_HOST")
    api_port: int = Field(default=8000, alias="EDUX_API_PORT")
    cors_origins_raw: str = Field(
        default="http://localhost:3100,http://127.0.0.1:3100,http://localhost:3000",
        alias="EDUX_CORS_ORIGINS",
    )

    database_url: str = Field(
        default="postgresql+psycopg://edux:edux_dev_secret@localhost:5434/edux",
        alias="DATABASE_URL",
    )

    secret_key: str = Field(
        default="dev-only-edux-secret-key-change-in-prod-64-bytes-minimum-length",
        alias="EDUX_SECRET_KEY",
    )
    session_cookie_name: str = Field(default="edux_session", alias="EDUX_SESSION_COOKIE_NAME")
    csrf_cookie_name: str = Field(default="edux_csrf", alias="EDUX_CSRF_COOKIE_NAME")
    session_ttl_hours: int = Field(default=24, alias="EDUX_SESSION_TTL_HOURS")
    cookie_secure: bool = Field(default=False, alias="EDUX_COOKIE_SECURE")

    storage_provider: str = Field(default="local", alias="STORAGE_PROVIDER")
    storage_local_dir: str = Field(default="./storage_data", alias="STORAGE_LOCAL_DIR")
    storage_max_upload_mb: int = Field(default=150, alias="STORAGE_MAX_UPLOAD_MB")
    s3_endpoint_url: str = Field(default="", alias="S3_ENDPOINT_URL")
    s3_access_key_id: str = Field(default="", alias="S3_ACCESS_KEY_ID")
    s3_secret_access_key: str = Field(default="", alias="S3_SECRET_ACCESS_KEY")
    s3_bucket_name: str = Field(default="edux-media", alias="S3_BUCKET_NAME")
    s3_region: str = Field(default="auto", alias="S3_REGION")
    s3_public_base_url: str = Field(default="", alias="S3_PUBLIC_BASE_URL")

    ai_primary_provider: str = Field(default="gemini", alias="AI_PRIMARY_PROVIDER")
    ai_enable_curriculum_fallback: bool = Field(default=True, alias="AI_ENABLE_CURRICULUM_FALLBACK")
    ai_request_timeout_seconds: float = Field(default=20.0, alias="AI_REQUEST_TIMEOUT_SECONDS")
    ai_max_retries: int = Field(default=1, alias="AI_MAX_RETRIES")
    ai_daily_token_budget_per_student: int = Field(
        default=120000, alias="AI_DAILY_TOKEN_BUDGET_PER_STUDENT"
    )
    ai_daily_cost_cap_usd_per_user: float = Field(
        default=1.00, alias="AI_DAILY_COST_CAP_USD_PER_USER"
    )

    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_tutor_model: str = Field(default="gemini-helium", alias="GEMINI_TUTOR_MODEL")
    gemini_generator_model: str = Field(default="gemini-helium", alias="GEMINI_GENERATOR_MODEL")
    gemini_tts_model: str = Field(default="gemini-3.8-flash-lite-tts", alias="GEMINI_TTS_MODEL")
    gemini_stt_model: str = Field(default="gemini-transcribe-1", alias="GEMINI_STT_MODEL")

    ollama_base_url: str = Field(default="http://127.0.0.1:11434", alias="OLLAMA_BASE_URL")
    ollama_tutor_model: str = Field(default="deepseek-coder:latest", alias="OLLAMA_TUTOR_MODEL")
    ollama_generator_model: str = Field(
        default="deepseek-coder:latest", alias="OLLAMA_GENERATOR_MODEL"
    )

    openai_compat_base_url: str = Field(default="", alias="OPENAI_COMPAT_BASE_URL")
    openai_compat_api_key: str = Field(default="", alias="OPENAI_COMPAT_API_KEY")
    openai_compat_tutor_model: str = Field(
        default="gpt-4o-mini", alias="OPENAI_COMPAT_TUTOR_MODEL"
    )
    openai_compat_generator_model: str = Field(
        default="gpt-4o-mini", alias="OPENAI_COMPAT_GENERATOR_MODEL"
    )

    stt_provider: str = Field(default="browser_fallback", alias="STT_PROVIDER")
    faster_whisper_model: str = Field(default="tiny", alias="FASTER_WHISPER_MODEL")
    tts_provider: str = Field(default="indic_tiny_tts", alias="TTS_PROVIDER")
    indic_tiny_tts_en_model: str = Field(
        default="sulabhkatiyar/indic-tiny-tts-english", alias="INDIC_TINY_TTS_EN_MODEL"
    )
    indic_tiny_tts_ml_model: str = Field(
        default="sulabhkatiyar/indic-tiny-tts-malayalam", alias="INDIC_TINY_TTS_ML_MODEL"
    )
    indic_tiny_tts_voice: str = Field(default="female", alias="INDIC_TINY_TTS_VOICE")
    piper_binary_path: str = Field(default="", alias="PIPER_BINARY_PATH")
    piper_voice_model_en: str = Field(default="", alias="PIPER_VOICE_MODEL_EN")
    piper_voice_model_ml: str = Field(default="", alias="PIPER_VOICE_MODEL_ML")

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]

    @property
    def resolved_storage_dir(self) -> Path:
        path = Path(self.storage_local_dir).resolve()
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
