from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine
import app.models.user
import app.models.resume
import app.models.job
import app.models.application
from app.api.v1.auth import router as auth_router
from app.api.v1.resumes import router as resumes_router
from app.api.v1.jobs import router as jobs_router
from app.api.v1.applications import router as applications_router
from app.api.v1.ai import router as ai_router
from app.api.v1.admin import router as admin_router


# Tự động tạo bảng trong PostgreSQL nếu chưa tồn tại
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="HireFlow AI API",
    description="Backend API cho Nền tảng Tuyển dụng thông minh tích hợp AI",
    version="1.0.0",
)

# Cấu hình CORS để Frontend (port 3000) gọi được vào Backend (port 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Gắn toàn bộ 5 Router API v1
app.include_router(auth_router, prefix="/api/v1")
app.include_router(resumes_router, prefix="/api/v1")
app.include_router(jobs_router, prefix="/api/v1")
app.include_router(applications_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")


@app.get("/")
def read_root():
    return {
        "status": "success",
        "message": "HireFlow AI API is running!",
    }