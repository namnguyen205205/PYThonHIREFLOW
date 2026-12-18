from datetime import datetime
from typing import Any, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


# --- Các khối nội dung bên trong CV (khớp 100% với Frontend open-resume) ---
class ResumeProfileSchema(BaseModel):
    name: str = ""
    email: str = ""
    phone: str = ""
    url: str = ""
    summary: str = ""
    location: str = ""


class WorkExperienceSchema(BaseModel):
    company: str = ""
    jobTitle: str = ""
    date: str = ""
    descriptions: list[str] = Field(default_factory=list)


class EducationSchema(BaseModel):
    school: str = ""
    degree: str = ""
    date: str = ""
    gpa: str = ""
    descriptions: list[str] = Field(default_factory=list)


class ProjectSchema(BaseModel):
    project: str = ""
    date: str = ""
    descriptions: list[str] = Field(default_factory=list)


class FeaturedSkillSchema(BaseModel):
    skill: str = ""
    rating: int = Field(default=4, ge=0, le=5)


class ResumeSkillsSchema(BaseModel):
    featuredSkills: list[FeaturedSkillSchema] = Field(default_factory=list)
    descriptions: list[str] = Field(default_factory=list)


class ResumeCustomSchema(BaseModel):
    descriptions: list[str] = Field(default_factory=list)


class ResumeContentSchema(BaseModel):
    profile: ResumeProfileSchema = Field(default_factory=ResumeProfileSchema)
    workExperiences: list[WorkExperienceSchema] = Field(default_factory=list)
    educations: list[EducationSchema] = Field(default_factory=list)
    projects: list[ProjectSchema] = Field(default_factory=list)
    skills: ResumeSkillsSchema = Field(default_factory=ResumeSkillsSchema)
    custom: ResumeCustomSchema = Field(default_factory=ResumeCustomSchema)


# --- Schema cho các API Tạo / Sửa / Đọc CV ---
class ResumeCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200, description="Tên CV")
    template_code: str = Field(default="classic", max_length=50)
    content: ResumeContentSchema = Field(default_factory=ResumeContentSchema)
    settings: Optional[dict[str, Any]] = None
    is_default: bool = False


class ResumeUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    template_code: Optional[str] = Field(None, max_length=50)
    content: Optional[ResumeContentSchema] = None
    settings: Optional[dict[str, Any]] = None
    is_default: Optional[bool] = None


class ResumeResponse(BaseModel):
    id: UUID
    candidate_id: UUID
    title: str
    template_code: str
    content: ResumeContentSchema
    settings: Optional[dict[str, Any]] = None
    is_default: bool
    version: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)