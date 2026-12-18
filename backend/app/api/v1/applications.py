from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models.user import User, UserRole
from app.schemas.application import (
    ApplicationCreate,
    ApplicationResponse,
    ResumeSnapshotResponse,
    UpdateStatusRequest,
)
from app.services import application_service

router = APIRouter(tags=["Applications"])


# --- 1. Ứng viên (CANDIDATE) ---
@router.post(
    "/jobs/{job_id}/applications",
    response_model=ApplicationResponse,
    status_code=status.HTTP_201_CREATED,
)
def apply_job(
    job_id: UUID,
    data: ApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return application_service.apply_to_job(db, current_user.id, job_id, data)


@router.get("/candidates/me/applications", response_model=list[ApplicationResponse])
def my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return application_service.list_candidate_applications(db, current_user.id)


@router.post(
    "/candidates/me/applications/{application_id}/withdraw",
    response_model=ApplicationResponse,
)
def withdraw_my_application(
    application_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return application_service.withdraw_application(db, current_user.id, application_id)


# --- 2. Nhà tuyển dụng (RECRUITER) ---
@router.get("/recruiter/applications", response_model=list[ApplicationResponse])
def recruiter_list_applications(
    job_id: Optional[UUID] = Query(None, description="Lọc theo 1 tin tuyển dụng cụ thể (tùy chọn)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return application_service.list_recruiter_applications(db, current_user.id, job_id)


@router.get(
    "/recruiter/applications/{application_id}/resume",
    response_model=ResumeSnapshotResponse,
)
def recruiter_view_resume_snapshot(
    application_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return application_service.get_application_resume_snapshot(
        db, current_user.id, application_id
    )


@router.patch(
    "/recruiter/applications/{application_id}/status",
    response_model=ApplicationResponse,
)
def recruiter_update_status(
    application_id: UUID,
    data: UpdateStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return application_service.update_application_status(
        db, current_user.id, application_id, data
    )