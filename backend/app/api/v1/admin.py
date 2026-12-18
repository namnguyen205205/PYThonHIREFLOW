from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models.application import Application
from app.models.job import Job, JobStatus
from app.models.resume import Resume
from app.models.user import User, UserRole

router = APIRouter(prefix="/admin", tags=["Admin"])


class AdminUserItem(BaseModel):
    id: UUID
    email: str
    role: str
    is_active: bool
    display_name: Optional[str] = None
    created_at: datetime


class AdminJobModerationRequest(BaseModel):
    status: Literal["DRAFT", "PUBLISHED", "CLOSED"]


class AdminJobItem(BaseModel):
    id: UUID
    title: str
    company_name: str
    location: str
    level: str
    status: str
    recruiter_email: Optional[str] = None
    created_at: datetime


# 1. Thống kê tổng quan hệ thống (FR-24 / UC-18)
@router.get("/statistics")
def get_system_statistics(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_candidates = (
        db.query(func.count(User.id))
        .filter(User.role == UserRole.CANDIDATE.value)
        .scalar()
        or 0
    )
    total_recruiters = (
        db.query(func.count(User.id))
        .filter(User.role == UserRole.RECRUITER.value)
        .scalar()
        or 0
    )
    total_resumes = db.query(func.count(Resume.id)).scalar() or 0
    total_jobs = db.query(func.count(Job.id)).scalar() or 0
    published_jobs = (
        db.query(func.count(Job.id))
        .filter(Job.status == JobStatus.PUBLISHED.value)
        .scalar()
        or 0
    )
    total_applications = db.query(func.count(Application.id)).scalar() or 0

    status_rows = (
        db.query(Application.status, func.count(Application.id))
        .group_by(Application.status)
        .all()
    )
    applications_by_status = {row[0]: row[1] for row in status_rows}

    return {
        "total_users": total_users,
        "total_candidates": total_candidates,
        "total_recruiters": total_recruiters,
        "total_resumes": total_resumes,
        "total_jobs": total_jobs,
        "published_jobs": published_jobs,
        "closed_jobs": total_jobs - published_jobs,
        "total_applications": total_applications,
        "applications_by_status": applications_by_status,
    }


# 2. Quản lý tài khoản người dùng (FR-23 / UC-17)
@router.get("/users", response_model=list[AdminUserItem])
def list_all_users(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        display_name = None
        if u.candidate_profile and u.candidate_profile.full_name:
            display_name = u.candidate_profile.full_name
        elif u.recruiter_profile and u.recruiter_profile.company_name:
            display_name = u.recruiter_profile.company_name
        result.append(
            AdminUserItem(
                id=u.id,
                email=u.email,
                role=u.role,
                is_active=u.is_active,
                display_name=display_name,
                created_at=u.created_at,
            )
        )
    return result


@router.patch("/users/{user_id}/toggle-active")
def toggle_user_active(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    if user_id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Không thể tự khóa tài khoản Admin đang đăng nhập.",
        )
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy người dùng.",
        )
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return {
        "id": str(user.id),
        "email": user.email,
        "is_active": user.is_active,
        "message": "Đã mở khóa tài khoản." if user.is_active else "Đã khóa tài khoản.",
    }


# 3. Kiểm duyệt tin tuyển dụng (FR-23 / BR-11)
@router.get("/jobs", response_model=list[AdminJobItem])
def list_all_jobs_for_admin(
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    return [
        AdminJobItem(
            id=j.id,
            title=j.title,
            company_name=j.company_name,
            location=j.location,
            level=j.level,
            status=j.status,
            recruiter_email=j.recruiter.email if j.recruiter else None,
            created_at=j.created_at,
        )
        for j in jobs
    ]


@router.patch("/jobs/{job_id}/status")
def moderate_job_status(
    job_id: UUID,
    data: AdminJobModerationRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tin tuyển dụng.",
        )
    job.status = data.status
    db.commit()
    db.refresh(job)
    return {
        "id": str(job.id),
        "title": job.title,
        "status": job.status,
        "message": f"Đã cập nhật trạng thái tin sang {job.status}.",
    }