from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "HireFlow AI"
    DATABASE_URL: str = "postgresql+psycopg2://postgres:nam205205@localhost:5432/hireflow_db"
    SECRET_KEY: str = "hireflow_super_secret_jwt_key_2026_internship"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # Token sống 24h
    GEMINI_API_KEY: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"

# Khởi tạo đối tượng settings dùng chung cho toàn bộ dự án
settings = Settings()
