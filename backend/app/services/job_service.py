from datetime import datetime, timezone
from typing import Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy import String, cast, or_
from sqlalchemy.orm import Session

from app.models.job import Job, JobStatus, SavedJob
from app.models.user import User
from app.schemas.job import JobCreate, JobListResponse, JobUpdate


def _to_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


# --- 1. Công khai cho Guest & Candidate ---
def list_public_jobs(
    db: Session,
    keyword: Optional[str] = None,
    location: Optional[str] = None,
    employment_type: Optional[str] = None,
    level: Optional[str] = None,
    skill: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> JobListResponse:
    now = datetime.utcnow()
    query = db.query(Job).filter(
        Job.status == JobStatus.PUBLISHED.value,
        or_(Job.expires_at.is_(None), Job.expires_at >= now),
    )

    if keyword:
        kw = f"%{keyword.strip()}%"
        query = query.filter(
            or_(
                Job.title.ilike(kw),
                Job.company_name.ilike(kw),
                Job.description.ilike(kw),
                cast(Job.skills, String).ilike(kw),
            )
        )
    if location:
        query = query.filter(Job.location.ilike(f"%{location.strip()}%"))
    if employment_type:
        query = query.filter(Job.employment_type == employment_type)
    if level:
        query = query.filter(Job.level == level)
    if skill:
        query = query.filter(cast(Job.skills, String).ilike(f"%{skill.strip()}%"))

    total = query.count()
    items = (
        query.order_by(Job.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return JobListResponse(items=items, total=total, page=page, page_size=page_size)


def get_public_job(db: Session, job_id: UUID) -> Job:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job or job.status != JobStatus.PUBLISHED.value:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tin tuyển dụng.",
        )
    return job


# --- 2. Dành cho Recruiter ---
def _get_owned_job(db: Session, recruiter_id: UUID, job_id: UUID) -> Job:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tin tuyển dụng.",
        )
    if job.recruiter_id != recruiter_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền chỉnh sửa tin tuyển dụng này.",
        )
    return job


def list_recruiter_jobs(db: Session, recruiter_id: UUID) -> list[Job]:
    return (
        db.query(Job)
        .filter(Job.recruiter_id == recruiter_id)
        .order_by(Job.created_at.desc())
        .all()
    )


def create_job(db: Session, recruiter: User, data: JobCreate) -> Job:
    default_company = (
        recruiter.recruiter_profile.company_name
        if recruiter.recruiter_profile and recruiter.recruiter_profile.company_name
        else "Công ty chưa cập nhật"
    )
    cleaned_skills = [s.strip() for s in data.skills if s.strip()]

    job = Job(
        recruiter_id=recruiter.id,
        company_name=(data.company_name or default_company).strip(),
        title=data.title.strip(),
        location=data.location.strip(),
        employment_type=data.employment_type,
        level=data.level,
        salary_min=data.salary_min,
        salary_max=data.salary_max,
        description=data.description,
        requirements=data.requirements,
        skills=cleaned_skills,
        status=data.status,
        expires_at=_to_naive_utc(data.expires_at),
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def update_job(
    db: Session, recruiter_id: UUID, job_id: UUID, data: JobUpdate
) -> Job:
    job = _get_owned_job(db, recruiter_id, job_id)
    updates = data.model_dump(exclude_unset=True)

    if "skills" in updates and updates["skills"] is not None:
        updates["skills"] = [s.strip() for s in updates["skills"] if s.strip()]
    if "expires_at" in updates:
        updates["expires_at"] = _to_naive_utc(updates["expires_at"])

    new_min = updates.get("salary_min", job.salary_min)
    new_max = updates.get("salary_max", job.salary_max)
    if new_min is not None and new_max is not None and new_max < new_min:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu.",
        )

    for key, value in updates.items():
        setattr(job, key, value)

    db.commit()
    db.refresh(job)
    return job


def delete_job(db: Session, recruiter_id: UUID, job_id: UUID) -> None:
    job = _get_owned_job(db, recruiter_id, job_id)
    db.delete(job)
    db.commit()


# --- 3. Lưu việc làm (Candidate - FR-16) ---
def save_job(db: Session, candidate_id: UUID, job_id: UUID) -> dict:
    get_public_job(db, job_id)
    existing = (
        db.query(SavedJob)
        .filter(SavedJob.candidate_id == candidate_id, SavedJob.job_id == job_id)
        .first()
    )
    if not existing:
        db.add(SavedJob(candidate_id=candidate_id, job_id=job_id))
        db.commit()
    return {"message": "Đã lưu việc làm."}


def unsave_job(db: Session, candidate_id: UUID, job_id: UUID) -> dict:
    db.query(SavedJob).filter(
        SavedJob.candidate_id == candidate_id, SavedJob.job_id == job_id
    ).delete()
    db.commit()
    return {"message": "Đã bỏ lưu việc làm."}


def list_saved_jobs(db: Session, candidate_id: UUID) -> list[Job]:
    return (
        db.query(Job)
        .join(SavedJob, SavedJob.job_id == Job.id)
        .filter(SavedJob.candidate_id == candidate_id)
        .order_by(SavedJob.created_at.desc())
        .all()
    )