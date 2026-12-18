from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models.user import User, UserRole
from app.schemas.job import JobCreate, JobListResponse, JobResponse, JobUpdate
from app.services import job_service

router = APIRouter(prefix="/jobs", tags=["Jobs"])


# --- 1. Công khai: Tìm kiếm & lọc việc làm (Guest / Candidate) ---
@router.get("", response_model=JobListResponse)
def list_jobs(
    keyword: Optional[str] = Query(None, description="Từ khóa tiêu đề, công ty, kỹ năng"),
    location: Optional[str] = Query(None, description="Địa điểm làm việc"),
    employment_type: Optional[str] = Query(None, description="FULL_TIME, PART_TIME, INTERNSHIP, REMOTE"),
    level: Optional[str] = Query(None, description="INTERN, FRESHER, JUNIOR, MIDDLE, SENIOR"),
    skill: Optional[str] = Query(None, description="Lọc theo kỹ năng"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    return job_service.list_public_jobs(
        db=db,
        keyword=keyword,
        location=location,
        employment_type=employment_type,
        level=level,
        skill=skill,
        page=page,
        page_size=page_size,
    )


# --- 2. Ứng viên: Danh sách việc đã lưu ---
@router.get("/saved/me", response_model=list[JobResponse])
def get_my_saved_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return job_service.list_saved_jobs(db, current_user.id)


# --- 3. Nhà tuyển dụng: Danh sách tin của mình (gồm cả DRAFT & CLOSED) ---
@router.get("/recruiter/me", response_model=list[JobResponse])
def get_my_recruiter_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return job_service.list_recruiter_jobs(db, current_user.id)


# --- 4. Nhà tuyển dụng: Tạo tin tuyển dụng mới ---
@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    data: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return job_service.create_job(db, current_user, data)


# --- 5. Công khai: Xem chi tiết 1 tin tuyển dụng ---
@router.get("/{job_id}", response_model=JobResponse)
def get_job_detail(job_id: UUID, db: Session = Depends(get_db)):
    return job_service.get_public_job(db, job_id)


# --- 6. Nhà tuyển dụng: Cập nhật / Đóng tin tuyển dụng ---
@router.patch("/{job_id}", response_model=JobResponse)
def update_job(
    job_id: UUID,
    data: JobUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    return job_service.update_job(db, current_user.id, job_id, data)


# --- 7. Nhà tuyển dụng: Xóa tin tuyển dụng ---
@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.RECRUITER)),
):
    job_service.delete_job(db, current_user.id, job_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- 8. Ứng viên: Lưu / Bỏ lưu việc làm ---
@router.post("/{job_id}/save")
def save_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return job_service.save_job(db, current_user.id, job_id)


@router.delete("/{job_id}/save")
def unsave_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return job_service.unsave_job(db, current_user.id, job_id)