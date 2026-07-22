from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/craft_contour"
    cors_origins: str = "http://localhost:3000,http://localhost:5173"

    jwt_secret_key: str = "dev-only-insecure-secret-override-in-every-real-environment"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 30
    password_reset_token_expire_minutes: int = 60

    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_from: str = "no-reply@craftandcontour.example"

    frontend_url: str = "http://localhost:3000"

    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    razorpay_webhook_secret: str = ""

    ai_gateway_api_key: str = ""
    ai_gateway_base_url: str = "https://ai-gateway.vercel.sh/v1"
    ai_gateway_image_model: str = "google/imagen-4.0-generate-001"
    ai_gateway_image_model_fallback: str = "bfl/flux-2-pro"

    ai_images_bucket_endpoint: str = ""
    ai_images_bucket_name: str = ""
    ai_images_bucket_region: str = "auto"
    ai_images_bucket_access_key_id: str = ""
    ai_images_bucket_secret_access_key: str = ""

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
