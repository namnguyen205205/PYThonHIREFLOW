from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator

EmploymentType = Literal["FULL_TIME", "PART_TIME", "INTERNSHIP", "REMOTE"]
JobLevel = Literal["INTERN", "FRESHER", "JUNIOR", "MIDDLE", "SENIOR"]
JobStatusLiteral = Literal["DRAFT", "PUBLISHED", "CLOSED"]


class JobCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200, description="Tiêu đề vị trí tuyển dụng")
    company_name: Optional[str] = Field(None, max_length=150, description="Tên công ty (để trống sẽ tự lấy theo hồ sơ Recruiter)")
    location: str = Field(default="Hà Nội", max_length=150)
    employment_type: EmploymentType = "FULL_TIME"
    level: JobLevel = "JUNIOR"
    salary_min: Optional[int] = Field(None, ge=0, description="Lương tối thiểu (triệu VNĐ)")
    salary_max: Optional[int] = Field(None, ge=0, description="Lương tối đa (triệu VNĐ)")
    description: str = Field(..., min_length=10, description="Mô tả công việc")
    requirements: Optional[str] = None
    skills: list[str] = Field(default_factory=list, description="Danh sách kỹ năng yêu cầu")
    status: JobStatusLiteral = "PUBLISHED"
    expires_at: Optional[datetime] = None

    @model_validator(mode="after")
    def validate_salary_range(self):
        if self.salary_min is not None and self.salary_max is not None:
            if self.salary_max < self.salary_min:
                raise ValueError("Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu")
        return self


class JobUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    company_name: Optional[str] = Field(None, max_length=150)
    location: Optional[str] = Field(None, max_length=150)
    employment_type: Optional[EmploymentType] = None
    level: Optional[JobLevel] = None
    salary_min: Optional[int] = Field(None, ge=0)
    salary_max: Optional[int] = Field(None, ge=0)
    description: Optional[str] = Field(None, min_length=10)
    requirements: Optional[str] = None
    skills: Optional[list[str]] = None
    status: Optional[JobStatusLiteral] = None
    expires_at: Optional[datetime] = None

    @model_validator(mode="after")
    def validate_salary_range(self):
        if self.salary_min is not None and self.salary_max is not None:
            if self.salary_max < self.salary_min:
                raise ValueError("Mức lương tối đa phải lớn hơn hoặc bằng mức lương tối thiểu")
        return self


class JobResponse(BaseModel):
    id: UUID
    recruiter_id: UUID
    company_name: str
    title: str
    location: str
    employment_type: str
    level: str
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    description: str
    requirements: Optional[str] = None
    skills: list[str]
    status: str
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class JobListResponse(BaseModel):
    items: list[JobResponse]
    total: int
    page: int
    page_size: int