from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, Field

from app.schemas.resume import ResumeContentSchema


# 1. Tối ưu 1 mục cụ thể trên CV (nối trực tiếp với các nút ✨ AI bên Frontend)
class ImproveTextRequest(BaseModel):
    field_type: Literal["summary", "experience", "skills"] = Field(
        ..., description="Loại mục cần tối ưu: summary | experience | skills"
    )
    target_role: str = Field(
        default="Backend Developer",
        max_length=120,
        description="Vị trí ứng tuyển mục tiêu",
    )
    current_text: str = Field(
        default="",
        max_length=3000,
        description="Nội dung hiện tại ứng viên đã nhập",
    )


class ImproveTextResponse(BaseModel):
    improved_text: str
    bullets: list[str] = Field(default_factory=list)
    mode: Literal["gemini", "fallback"] = "gemini"


# 2. AI tạo bản nháp CV hoàn chỉnh từ thông tin thô (UC-05 / FR-09)
class GenerateResumeRequest(BaseModel):
    target_role: str = Field(..., min_length=2, max_length=150, description="Vị trí muốn ứng tuyển")
    raw_profile_info: str = Field(
        ...,
        min_length=20,
        max_length=5000,
        description="Thông tin thật của ứng viên (tên, trường, kinh nghiệm, dự án, kỹ năng...)",
    )
    job_description: Optional[str] = Field(
        None,
        max_length=4000,
        description="JD công việc mục tiêu (tùy chọn để AI tối ưu từ khóa ATS)",
    )


class GenerateResumeResponse(BaseModel):
    draft_content: ResumeContentSchema
    note: str = "Đây là bản nháp do AI gợi ý. Vui lòng kiểm tra và chỉnh sửa trước khi lưu làm CV chính thức."
    mode: Literal["gemini", "fallback"] = "gemini"


# 3. AI Phân tích CV & So khớp với JD (FR-12 / FR-21 / UC-16)
class AnalyzeMatchRequest(BaseModel):
    resume_content: ResumeContentSchema
    job_id: Optional[UUID] = Field(None, description="ID của Job trong hệ thống (tùy chọn)")
    job_description: Optional[str] = Field(
        None, max_length=4000, description="Hoặc dán trực tiếp nội dung JD để so khớp"
    )


class AnalyzeMatchResponse(BaseModel):
    score: int = Field(..., ge=0, le=100, description="Điểm phù hợp tham khảo (0-100)")
    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    suggestions: list[str] = Field(default_factory=list)
    disclaimer: str = "Điểm matching chỉ mang tính tham khảo hỗ trợ, không tự động quyết định tuyển hay loại ứng viên."
    mode: Literal["gemini", "fallback"] = "gemini"