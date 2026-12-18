from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.resume import Resume
from app.schemas.resume import ResumeCreate, ResumeUpdate


def _unset_default_resumes(db: Session, candidate_id: UUID) -> None:
    db.query(Resume).filter(
        Resume.candidate_id == candidate_id,
        Resume.is_default == True,  # noqa: E712
    ).update({"is_default": False})


def list_my_resumes(db: Session, candidate_id: UUID) -> list[Resume]:
    return (
        db.query(Resume)
        .filter(Resume.candidate_id == candidate_id)
        .order_by(Resume.is_default.desc(), Resume.updated_at.desc())
        .all()
    )


def get_my_resume(db: Session, candidate_id: UUID, resume_id: UUID) -> Resume:
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy CV.",
        )
    if resume.candidate_id != candidate_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền truy cập CV này.",
        )
    return resume


def create_resume(db: Session, candidate_id: UUID, data: ResumeCreate) -> Resume:
    has_any = (
        db.query(Resume.id).filter(Resume.candidate_id == candidate_id).first()
        is not None
    )
    is_default = data.is_default or (not has_any)

    if is_default:
        _unset_default_resumes(db, candidate_id)

    resume = Resume(
        candidate_id=candidate_id,
        title=data.title,
        template_code=data.template_code,
        content=data.content.model_dump(),
        settings=data.settings or {},
        is_default=is_default,
        version=1,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return resume


def update_resume(
    db: Session, candidate_id: UUID, resume_id: UUID, data: ResumeUpdate
) -> Resume:
    resume = get_my_resume(db, candidate_id, resume_id)

    if data.is_default is True:
        _unset_default_resumes(db, candidate_id)

    if data.title is not None:
        resume.title = data.title
    if data.template_code is not None:
        resume.template_code = data.template_code
    if data.content is not None:
        resume.content = data.content.model_dump()
        resume.version += 1
    if data.settings is not None:
        resume.settings = data.settings
    if data.is_default is not None:
        resume.is_default = data.is_default

    db.commit()
    db.refresh(resume)
    return resume


def delete_resume(db: Session, candidate_id: UUID, resume_id: UUID) -> None:
    resume = get_my_resume(db, candidate_id, resume_id)
    db.delete(resume)
    db.commit()
    