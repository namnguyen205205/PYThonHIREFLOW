from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

# 1. Khởi tạo engine kết nối tới PostgreSQL
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True  # Kiểm tra kết nối trước khi thực thi query, tránh lỗi đứt kết nối
)

# 2. Khởi tạo phiên làm việc (Session)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 3. Lớp Base - Mọi Model (Bảng dữ liệu) sau này sẽ kế thừa từ lớp này
Base = declarative_base()

# 4. Dependency cung cấp DB Session cho các API Endpoint
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
        