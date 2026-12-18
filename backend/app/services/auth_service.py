from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import CandidateProfile, RecruiterProfile, User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


# 1. Nghiệp vụ Đăng ký tài khoản mới
def register_user(db: Session, data: RegisterRequest) -> User:
    # Kiểm tra email đã tồn tại chưa (BR-01)
    existing_user = db.query(User).filter(User.email == data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email này đã được đăng ký.",
        )

    # Tạo bản ghi User (mật khẩu đã được băm bằng bcrypt)
    new_user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(new_user)
    db.flush()  # Đẩy tạm để lấy new_user.id trước khi tạo profile

    # Tự động tạo hồ sơ tương ứng theo vai trò
    if data.role == UserRole.CANDIDATE.value:
        profile = CandidateProfile(
            user_id=new_user.id,
            full_name=data.full_name,
        )
        db.add(profile)
    elif data.role == UserRole.RECRUITER.value:
        profile = RecruiterProfile(
            user_id=new_user.id,
            company_name=data.company_name or data.full_name,
        )
        db.add(profile)

    db.commit()
    db.refresh(new_user)
    return new_user


# 2. Nghiệp vụ Đăng nhập và cấp JWT Token
def login_user(db: Session, data: LoginRequest) -> TokenResponse:
    user = db.query(User).filter(User.email == data.email).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email hoặc mật khẩu không chính xác.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản đã bị khóa.",
        )

    access_token = create_access_token(
        data={"sub": str(user.id), "role": user.role}
    )

    return TokenResponse(
        access_token=access_token,
        user=user,
    )