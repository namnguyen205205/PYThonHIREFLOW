from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.models.user import User, UserRole
from app.schemas.ai import (
    AnalyzeMatchRequest,
    AnalyzeMatchResponse,
    GenerateResumeRequest,
    GenerateResumeResponse,
    ImproveTextRequest,
    ImproveTextResponse,
)
from app.services import ai_service

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/resume/improve", response_model=ImproveTextResponse)
def improve_resume_text(
    data: ImproveTextRequest,
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return ai_service.improve_resume_section(data)


@router.post("/resume/generate", response_model=GenerateResumeResponse)
def generate_resume(
    data: GenerateResumeRequest,
    current_user: User = Depends(require_roles(UserRole.CANDIDATE)),
):
    return ai_service.generate_resume_draft(data)


@router.post("/resume/analyze", response_model=AnalyzeMatchResponse)
def analyze_resume(
    data: AnalyzeMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ai_service.analyze_and_match(db, data)