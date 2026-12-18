import copy
import json
from datetime import datetime
from typing import Optional
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.application import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
)
from app.models.job import Job, JobStatus
from app.models.resume import Resume
from app.schemas.application import (
    ApplicationCreate,
    ApplicationResponse,
    ResumeSnapshotResponse,
    UpdateStatusRequest,
)

# State Machine: Các bước chuyển trạng thái hợp lệ cho Recruiter (BR-10)
ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    ApplicationStatus.APPLIED.value: {
        ApplicationStatus.SCREENING.value,
        ApplicationStatus.INTERVIEWING.value,
        ApplicationStatus.REJECTED.value,
    },
    ApplicationStatus.SCREENING.value: {
        ApplicationStatus.INTERVIEWING.value,
        ApplicationStatus.OFFERED.value,
        ApplicationStatus.REJECTED.value,
    },
    ApplicationStatus.INTERVIEWING.value: {
        ApplicationStatus.OFFERED.value,
        ApplicationStatus.REJECTED.value,
    },
    ApplicationStatus.OFFERED.value: {
        ApplicationStatus.HIRED.value,
        ApplicationStatus.REJECTED.value,
    },
    ApplicationStatus.HIRED.value: set(),
    ApplicationStatus.REJECTED.value: set(),
    ApplicationStatus.WITHDRAWN.value: set(),
}

# Các trạng thái cho phép Candidate chủ động rút đơn
WITHDRAWABLE_STATUSES = {
    ApplicationStatus.APPLIED.value,
    ApplicationStatus.SCREENING.value,
    ApplicationStatus.INTERVIEWING.value,
}


def _calculate_skill_match_score(job_skills: list[str], resume_content: dict) -> Optional[int]:
    if not job_skills:
        return None  # TC-12: Job không có danh sách kỹ năng thì trả None, không lỗi
    resume_text = json.dumps(resume_content, ensure_ascii=False).lower()
    matched = sum(1 for skill in job_skills if skill.strip() and skill.lower() in resume_text)
    return round((matched / len(job_skills)) * 100)


def _serialize_application(app: Application) -> ApplicationResponse:
    candidate_name = None
    if app.candidate and app.candidate.candidate_profile:
        candidate_name = app.candidate.candidate_profile.full_name
    if not candidate_name and isinstance(app.resume_snapshot, dict):
        candidate_name = app.resume_snapshot.get("profile", {}).get("name") or None

    return ApplicationResponse(
        id=app.id,
        job_id=app.job_id,
        candidate_id=app.candidate_id,
        resume_id=app.resume_id,
        resume_title=app.resume_title,
        cover_letter=app.cover_letter,
        status=app.status,
        ai_match_score=app.ai_match_score,
        applied_at=app.applied_at,
        updated_at=app.updated_at,
        job_title=app.job.title if app.job else None,
        company_name=app.job.company_name if app.job else None,
        candidate_name=candidate_name,
        candidate_email=app.candidate.email if app.candidate else None,
        history=app.history,
    )


# --- 1. Ứng viên nộp đơn ---
def apply_to_job(
    db: Session, candidate_id: UUID, job_id: UUID, data: ApplicationCreate
) -> ApplicationResponse:
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin tuyển dụng.")

    # Kiểm tra BR-04 & TC-08: chỉ job PUBLISHED và còn hạn mới được nộp
    if job.status != JobStatus.PUBLISHED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tin tuyển dụng này đã đóng hoặc chưa được công khai.",
        )
    if job.expires_at and job.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tin tuyển dụng này đã hết hạn nộp hồ sơ.",
        )

    # Kiểm tra BR-05 & TC-09: chống nộp trùng khi đơn cũ chưa bị rút
    existing = (
        db.query(Application)
        .filter(
            Application.job_id == job_id,
            Application.candidate_id == candidate_id,
            Application.status != ApplicationStatus.WITHDRAWN.value,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bạn đã ứng tuyển vào công việc này rồi.",
        )

    # Kiểm tra CV có tồn tại và thuộc chính chủ Candidate không
    resume = db.query(Resume).filter(Resume.id == data.resume_id).first()
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy CV đã chọn.")
    if resume.candidate_id != candidate_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không thể dùng CV của người khác để ứng tuyển.",
        )

    # BR-06: Đóng băng snapshot nội dung CV tại thời điểm nộp
    snapshot = copy.deepcopy(resume.content)
    score = _calculate_skill_match_score(job.skills or [], snapshot)

    application = Application(
        job_id=job_id,
        candidate_id=candidate_id,
        resume_id=resume.id,
        resume_title=resume.title,
        resume_snapshot=snapshot,
        cover_letter=data.cover_letter,
        status=ApplicationStatus.APPLIED.value,
        ai_match_score=score,
    )
    db.add(application)
    db.flush()

    # BR-10: Ghi log lịch sử trạng thái ban đầu
    db.add(
        ApplicationStatusHistory(
            application_id=application.id,
            old_status=None,
            new_status=ApplicationStatus.APPLIED.value,
            changed_by=candidate_id,
            note="Ứng viên nộp hồ sơ",
        )
    )
    db.commit()
    db.refresh(application)
    return _serialize_application(application)


# --- 2. Ứng viên xem đơn của mình & Rút đơn ---
def list_candidate_applications(db: Session, candidate_id: UUID) -> list[ApplicationResponse]:
    apps = (
        db.query(Application)
        .filter(Application.candidate_id == candidate_id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    return [_serialize_application(a) for a in apps]


def withdraw_application(
    db: Session, candidate_id: UUID, application_id: UUID
) -> ApplicationResponse:
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn ứng tuyển.")
    if app.candidate_id != candidate_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bạn không có quyền thao tác đơn này.")
    if app.status not in WITHDRAWABLE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Không thể rút đơn khi đang ở trạng thái {app.status}.",
        )

    old_status = app.status
    app.status = ApplicationStatus.WITHDRAWN.value
    db.add(
        ApplicationStatusHistory(
            application_id=app.id,
            old_status=old_status,
            new_status=ApplicationStatus.WITHDRAWN.value,
            changed_by=candidate_id,
            note="Ứng viên chủ động rút đơn",
        )
    )
    db.commit()
    db.refresh(app)
    return _serialize_application(app)


# --- 3. Nhà tuyển dụng quản lý đơn & xem CV Snapshot ---
def _get_recruiter_application(
    db: Session, recruiter_id: UUID, application_id: UUID
) -> Application:
    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy đơn ứng tuyển.")
    if not app.job or app.job.recruiter_id != recruiter_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền xem hoặc xử lý đơn ứng tuyển của nhà tuyển dụng khác.",
        )
    return app


def list_recruiter_applications(
    db: Session, recruiter_id: UUID, job_id: Optional[UUID] = None
) -> list[ApplicationResponse]:
    query = (
        db.query(Application)
        .join(Job, Job.id == Application.job_id)
        .filter(Job.recruiter_id == recruiter_id)
    )
    if job_id:
        query = query.filter(Application.job_id == job_id)
    apps = query.order_by(Application.applied_at.desc()).all()
    return [_serialize_application(a) for a in apps]


def get_application_resume_snapshot(
    db: Session, recruiter_id: UUID, application_id: UUID
) -> ResumeSnapshotResponse:
    app = _get_recruiter_application(db, recruiter_id, application_id)
    serialized = _serialize_application(app)
    return ResumeSnapshotResponse(
        application_id=app.id,
        resume_title=app.resume_title,
        candidate_name=serialized.candidate_name,
        candidate_email=serialized.candidate_email,
        applied_at=app.applied_at,
        resume_snapshot=app.resume_snapshot,
    )


def update_application_status(
    db: Session, recruiter_id: UUID, application_id: UUID, data: UpdateStatusRequest
) -> ApplicationResponse:
    app = _get_recruiter_application(db, recruiter_id, application_id)

    allowed = ALLOWED_TRANSITIONS.get(app.status, set())
    if data.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Không thể chuyển trạng thái từ {app.status} sang {data.status}.",
        )

    old_status = app.status
    app.status = data.status
    db.add(
        ApplicationStatusHistory(
            application_id=app.id,
            old_status=old_status,
            new_status=data.status,
            changed_by=recruiter_id,
            note=data.note,
        )
    )
    db.commit()
    db.refresh(app)
    return _serialize_application(app)