from uuid import UUID
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_roles
from app.models.user import User, UserRole
from app.schemas.resume import ResumeCreate, ResumeResponse, ResumeUpdate
from app.services import resume_service

router = APIRouter(prefix="/resumes", tags=["Resumes"])


@router.get("", response_model=list[ResumeResponse])
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return resume_service.list_my_resumes(db, current_user.id)


@router.post("", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
def create_resume(
    data: ResumeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return resume_service.create_resume(db, current_user.id, data)


@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return resume_service.get_my_resume(db, current_user.id, resume_id)


@router.put("/{resume_id}", response_model=ResumeResponse)
def update_resume(
    resume_id: UUID,
    data: ResumeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return resume_service.update_resume(db, current_user.id, resume_id, data)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    resume_service.delete_resume(db, current_user.id, resume_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)