from datetime import datetime
from typing import Any, Literal, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

RecruiterTargetStatus = Literal[
    "SCREENING", "INTERVIEWING", "OFFERED", "HIRED", "REJECTED"
]


class ApplicationCreate(BaseModel):
    resume_id: UUID = Field(..., description="ID của CV mà ứng viên chọn để nộp")
    cover_letter: Optional[str] = Field(None, max_length=2000, description="Thư giới thiệu (tùy chọn)")


class UpdateStatusRequest(BaseModel):
    status: RecruiterTargetStatus
    note: Optional[str] = Field(None, max_length=500, description="Ghi chú nội bộ / lý do chuyển trạng thái")


class StatusHistoryResponse(BaseModel):
    id: UUID
    old_status: Optional[str] = None
    new_status: str
    changed_by: Optional[UUID] = None
    note: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApplicationResponse(BaseModel):
    id: UUID
    job_id: UUID
    candidate_id: UUID
    resume_id: Optional[UUID] = None
    resume_title: str
    cover_letter: Optional[str] = None
    status: str
    ai_match_score: Optional[int] = None
    applied_at: datetime
    updated_at: datetime
    # Thông tin bổ trợ để Frontend hiển thị luôn không cần gọi thêm API
    job_title: Optional[str] = None
    company_name: Optional[str] = None
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    history: list[StatusHistoryResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ResumeSnapshotResponse(BaseModel):
    application_id: UUID
    resume_title: str
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    applied_at: datetime
    resume_snapshot: dict[str, Any]