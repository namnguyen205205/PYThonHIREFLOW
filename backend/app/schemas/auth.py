import re
from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# 1. Dữ liệu gửi lên khi Đăng ký
class RegisterRequest(BaseModel):
    email: str = Field(..., description="Email đăng nhập")
    password: str = Field(..., min_length=6, max_length=72, description="Mật khẩu từ 6 đến 72 ký tự")
    full_name: str = Field(..., min_length=2, max_length=100, description="Họ và tên")
    role: Literal["CANDIDATE", "RECRUITER"] = "CANDIDATE"
    company_name: Optional[str] = Field(None, max_length=150, description="Tên công ty (nếu là Recruiter)")

    @field_validator("email")
    @classmethod
    def validate_and_normalize_email(cls, v: str) -> str:
        email = v.strip().lower()
        if not EMAIL_REGEX.match(email):
            raise ValueError("Định dạng email không hợp lệ")
        return email


# 2. Dữ liệu gửi lên khi Đăng nhập
class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


# 3. Dữ liệu thông tin User trả về (an toàn, không chứa password_hash)
class UserResponse(BaseModel):
    id: UUID
    email: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# 4. Dữ liệu trả về khi Đăng nhập thành công
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    