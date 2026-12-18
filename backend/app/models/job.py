import uuid
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class JobStatus(str, Enum):
    DRAFT = "DRAFT"            # Bản nháp (chưa công khai)
    PUBLISHED = "PUBLISHED"    # Đang tuyển (ứng viên thấy và nộp được)
    CLOSED = "CLOSED"          # Đã đóng tuyển


class Job(Base):
    __tablename__ = "jobs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    recruiter_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_name = Column(String(150), nullable=False)
    title = Column(String(200), nullable=False, index=True)
    location = Column(String(150), nullable=False, default="Hà Nội")
    employment_type = Column(String(50), nullable=False, default="FULL_TIME")  # FULL_TIME, PART_TIME, INTERNSHIP, REMOTE
    level = Column(String(50), nullable=False, default="JUNIOR")  # INTERN, FRESHER, JUNIOR, MIDDLE, SENIOR
    salary_min = Column(Integer, nullable=True)  # Đơn vị: triệu VNĐ (ví dụ: 15)
    salary_max = Column(Integer, nullable=True)  # Ví dụ: 25
    description = Column(Text, nullable=False)
    requirements = Column(Text, nullable=True)
    skills = Column(JSONB, nullable=False, default=list)  # Ví dụ: ["Python", "FastAPI", "PostgreSQL"]
    status = Column(String(30), nullable=False, default=JobStatus.PUBLISHED.value, index=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    recruiter = relationship("User")


class SavedJob(Base):
    __tablename__ = "saved_jobs"

    candidate_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    job_id = Column(
        UUID(as_uuid=True),
        ForeignKey("jobs.id", ondelete="CASCADE"),
        primary_key=True,
    )
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)