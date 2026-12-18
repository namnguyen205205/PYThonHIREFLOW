import uuid
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.core.database import Base

# 1. Định nghĩa các vai trò trong hệ thống
class UserRole(str, Enum):
    CANDIDATE = "CANDIDATE"      # Ứng viên
    RECRUITER = "RECRUITER"      # Nhà tuyển dụng
    ADMIN = "ADMIN"              # Quản trị viên

# 2. Bảng USERS: Quản lý tài khoản đăng nhập
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default=UserRole.CANDIDATE.value, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Quan hệ 1-1 với hồ sơ chi tiết
    candidate_profile = relationship("CandidateProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    recruiter_profile = relationship("RecruiterProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")

# 3. Bảng CANDIDATE_PROFILES: Thông tin chi tiết của Ứng viên
class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    # user_id vừa là PK vừa là FK trỏ về users.id (chuẩn hóa logic tối ưu query)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    full_name = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)
    location = Column(String(150), nullable=True)
    headline = Column(String(200), nullable=True)  # Ví dụ: "Backend Developer | Python, FastAPI"
    summary = Column(Text, nullable=True)          # Mục tiêu nghề nghiệp
    linkedin_url = Column(String(255), nullable=True)
    github_url = Column(String(255), nullable=True)
    portfolio_url = Column(String(255), nullable=True)

    user = relationship("User", back_populates="candidate_profile")

# 4. Bảng RECRUITER_PROFILES: Thông tin Nhà tuyển dụng
class RecruiterProfile(Base):
    __tablename__ = "recruiter_profiles"

    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    company_name = Column(String(150), nullable=True)
    position = Column(String(100), nullable=True)  # Chức danh, ví dụ: "HR Manager"
    phone = Column(String(20), nullable=True)

    user = relationship("User", back_populates="recruiter_profile")
    