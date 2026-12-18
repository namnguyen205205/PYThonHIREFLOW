import uuid
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship

from app.core.database import Base


class ApplicationStatus(str, Enum):
    APPLIED = "APPLIED"            # Mới nộp
    SCREENING = "SCREENING"        # Đang sàng lọc
    INTERVIEWING = "INTERVIEWING"  # Phỏng vấn
    OFFERED = "OFFERED"            # Đã gửi Offer
    HIRED = "HIRED"                # Trúng tuyển
    REJECTED = "REJECTED"          # Từ chối
    WITHDRAWN = "WITHDRAWN"        # Ứng viên tự rút đơn


class Application(Base):
    __tablename__ = "applications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    job_id = Column(
        UUID(as_uuid=True),
        ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    candidate_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # SET NULL để nếu ứng viên xóa CV gốc thì hồ sơ đã nộp vẫn còn nguyên qua resume_snapshot
    resume_id = Column(
        UUID(as_uuid=True),
        ForeignKey("resumes.id", ondelete="SET NULL"),
        nullable=True,
    )
    resume_title = Column(String(200), nullable=False)
    resume_snapshot = Column(JSONB, nullable=False)
    cover_letter = Column(Text, nullable=True)
    status = Column(
        String(30), nullable=False, default=ApplicationStatus.APPLIED.value, index=True
    )
    ai_match_score = Column(Integer, nullable=True)  # Điểm khớp AI (0 - 100)
    applied_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    job = relationship("Job")
    candidate = relationship("User", foreign_keys=[candidate_id])
    history = relationship(
        "ApplicationStatusHistory",
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="ApplicationStatusHistory.created_at",
    )


class ApplicationStatusHistory(Base):
    __tablename__ = "application_status_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(
        UUID(as_uuid=True),
        ForeignKey("applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    old_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    changed_by = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    application = relationship("Application", back_populates="history")