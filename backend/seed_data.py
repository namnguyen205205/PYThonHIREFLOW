import copy
from datetime import datetime, timedelta
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.user import CandidateProfile, RecruiterProfile, User, UserRole
from app.models.resume import Resume
from app.models.job import Job, JobStatus
from app.models.application import (
    Application,
    ApplicationStatus,
    ApplicationStatusHistory,
)


def get_or_create_user(db, email: str, password: str, role: UserRole, name: str, company: str = None):
    user = db.query(User).filter(User.email == email).first()
    if user:
        return user
    user = User(
        email=email,
        password_hash=hash_password(password),
        role=role.value,
        is_active=True,
    )
    db.add(user)
    db.flush()

    if role == UserRole.CANDIDATE:
        db.add(CandidateProfile(user_id=user.id, full_name=name, location="Hà Nội"))
    elif role == UserRole.RECRUITER:
        db.add(RecruiterProfile(user_id=user.id, company_name=company or name, position="HR Manager"))
    db.flush()
    return user


def build_sample_cv(name: str, email: str, phone: str, location: str, summary: str,
                    company: str, job_title: str, exp_bullets: list[str],
                    school: str, degree: str, gpa: str,
                    project: str, proj_desc: str, skills_desc: list[str], featured: list[tuple[str, int]]):
    featured_list = [{"skill": s, "rating": r} for s, r in featured]
    while len(featured_list) < 6:
        featured_list.append({"skill": "", "rating": 4})
    return {
        "profile": {
            "name": name,
            "email": email,
            "phone": phone,
            "url": f"github.com/{email.split('@')[0]}",
            "location": location,
            "summary": summary,
        },
        "workExperiences": [
            {
                "company": company,
                "jobTitle": job_title,
                "date": "06/2025 - Hiện tại",
                "descriptions": exp_bullets,
            }
        ],
        "educations": [
            {
                "school": school,
                "degree": degree,
                "date": "2021 - 2025",
                "gpa": gpa,
                "descriptions": ["Tham gia câu lạc bộ lập trình và nghiên cứu khoa học sinh viên"],
            }
        ],
        "projects": [
            {
                "project": project,
                "date": "2026",
                "descriptions": [proj_desc],
            }
        ],
        "skills": {
            "featuredSkills": featured_list[:6],
            "descriptions": skills_desc,
        },
        "custom": {"descriptions": []},
    }


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Tạo tài khoản Admin
        get_or_create_user(db, "admin@hireflow.vn", "admin123", UserRole.ADMIN, "Quản trị viên HireFlow")

        # 2. Tạo 3 Nhà tuyển dụng
        rec_fpt = get_or_create_user(
            db, "hr.fpt@hireflow.vn", "123456", UserRole.RECRUITER, "Nguyễn Thu Hà", "FPT Software"
        )
        rec_vng = get_or_create_user(
            db, "hr.vng@hireflow.vn", "123456", UserRole.RECRUITER, "Trần Minh Tuấn", "VNG Corporation"
        )
        rec_viettel = get_or_create_user(
            db, "hr.viettel@hireflow.vn", "123456", UserRole.RECRUITER, "Lê Phương Thảo", "Viettel Digital"
        )

        # 3. Tạo 4 Ứng viên + 4 CV hoàn chỉnh
        cand_specs = [
            (
                "an.nguyen@gmail.com",
                "Nguyễn Văn An",
                "CV Backend Python / FastAPI",
                build_sample_cv(
                    "Nguyễn Văn An", "an.nguyen@gmail.com", "0912 345 678", "Hà Nội",
                    "Kỹ sư Backend Python chuyên xây dựng REST API với FastAPI, SQLAlchemy và PostgreSQL.",
                    "Công ty Cổ phần MISA", "Fresher Backend Developer",
                    ["Phát triển hệ thống API quản lý nhân sự bằng Python FastAPI và PostgreSQL",
                     "Tối ưu truy vấn SQL giúp giảm 30% thời gian tải danh sách báo cáo"],
                    "Đại học Bách Khoa Hà Nội", "Kỹ sư Công nghệ Thông tin", "3.55 / 4.0",
                    "HireFlow AI - Nền tảng Tuyển dụng Thông minh",
                    "Thiết kế kiến trúc Backend FastAPI, xác thực JWT/RBAC, tích hợp Gemini AI sinh CV.",
                    ["Ngôn ngữ: Python, SQL, TypeScript", "Backend: FastAPI, SQLAlchemy, PostgreSQL, Docker, Git"],
                    [("Python", 5), ("FastAPI", 5), ("PostgreSQL", 4), ("Docker", 4)],
                ),
            ),
            (
                "bich.tran@gmail.com",
                "Trần Thị Bích",
                "CV Frontend React & Next.js",
                build_sample_cv(
                    "Trần Thị Bích", "bich.tran@gmail.com", "0987 654 321", "TP. Hồ Chí Minh",
                    "Lập trình viên Frontend yêu thích xây dựng giao diện mượt mà bằng React, Next.js và Tailwind CSS.",
                    "Tiki Corporation", "Junior Frontend Developer",
                    ["Xây dựng hệ thống giao diện Dashboard quản trị bằng React, TypeScript và Tailwind CSS",
                     "Tối ưu tốc độ tải trang và trải nghiệm Responsive trên thiết bị di động"],
                    "Đại học Công nghệ Thông tin - ĐHQG TP.HCM", "Cử nhân Kỹ thuật Phần mềm", "3.68 / 4.0",
                    "Hệ thống Thương mại điện tử MiniShop",
                    "Xây dựng SPA bằng Next.js, Redux Toolkit và tích hợp API thanh toán.",
                    ["Frontend: React, Next.js, TypeScript, Tailwind CSS, HTML/CSS", "Công cụ: Git, Figma, Jest"],
                    [("React", 5), ("TypeScript", 4), ("Next.js", 4), ("Tailwind CSS", 5)],
                ),
            ),
            (
                "nam.le@gmail.com",
                "Lê Hoàng Nam",
                "CV Kỹ sư AI / LLM & Python",
                build_sample_cv(
                    "Lê Hoàng Nam", "nam.le@gmail.com", "0905 111 222", "Hà Nội",
                    "Đam mê xử lý ngôn ngữ tự nhiên (NLP), RAG và ứng dụng mô hình ngôn ngữ lớn (LLM) vào sản phẩm thực tế.",
                    "VinBigData", "AI Engineer Intern",
                    ["Xây dựng pipeline trích xuất thông tin tài liệu bằng Python và LLM API",
                     "Đánh giá độ chính xác mô hình phân loại văn bản tiếng Việt đạt F1-score 91%"],
                    "Đại học Công nghệ - ĐHQG Hà Nội", "Cử nhân Khoa học Máy tính", "3.75 / 4.0",
                    "Chatbot Tư vấn Tuyển sinh dùng RAG & Gemini",
                    "Triển khai hệ thống hỏi đáp văn bản bằng Python, FastAPI, LangChain và Vector DB.",
                    ["AI/ML: Python, PyTorch, NLP, LLM, Prompt Engineering, RAG", "Backend: FastAPI, Docker, SQL"],
                    [("Python", 5), ("LLM", 4), ("NLP", 4), ("FastAPI", 4)],
                ),
            ),
            (
                "linh.pham@gmail.com",
                "Phạm Thùy Linh",
                "CV Data Analyst / Business Analyst",
                build_sample_cv(
                    "Phạm Thùy Linh", "linh.pham@gmail.com", "0936 888 999", "Đà Nẵng",
                    "Chuyên viên phân tích dữ liệu và nghiệp vụ với thế mạnh SQL, Python Pandas và trực quan hóa Power BI.",
                    "Shopee Việt Nam", "Data Analyst Intern",
                    ["Phân tích hành vi người dùng và xây dựng Dashboard KPI hàng tuần trên Power BI",
                     "Viết truy vấn SQL xử lý bộ dữ liệu giao dịch trên 2 triệu bản ghi"],
                    "Đại học Kinh tế Quốc dân", "Cử nhân Hệ thống Thông tin Quản lý", "3.60 / 4.0",
                    "Phân tích phễu chuyển đổi tuyển dụng (Recruitment Funnel)",
                    "Làm sạch dữ liệu bằng Python Pandas, trực quan hóa tỷ lệ chuyển đổi ứng viên.",
                    ["Phân tích: SQL, Python, Pandas, Power BI, Excel nâng cao", "Nghiệp vụ: SRS, Use Case, Agile"],
                    [("SQL", 5), ("Python", 4), ("Power BI", 4), ("Excel", 5)],
                ),
            ),
        ]

        candidates = []
        resumes = []
        for email, full_name, cv_title, cv_content in cand_specs:
            u = get_or_create_user(db, email, "123456", UserRole.CANDIDATE, full_name)
            candidates.append(u)
            r = db.query(Resume).filter(Resume.candidate_id == u.id, Resume.title == cv_title).first()
            if not r:
                r = Resume(
                    candidate_id=u.id,
                    title=cv_title,
                    template_code="classic",
                    content=cv_content,
                    is_default=True,
                    version=1,
                )
                db.add(r)
                db.flush()
            resumes.append(r)

        # 4. Tạo 10 Tin tuyển dụng đa dạng
        next_month = datetime.utcnow() + timedelta(days=45)
        job_specs = [
            (rec_fpt, "FPT Software", "Backend Developer (Python / FastAPI)", "Hà Nội", "FULL_TIME", "JUNIOR", 15, 25,
             ["Python", "FastAPI", "PostgreSQL", "Docker"],
             "Phát triển hệ thống API hiệu năng cao bằng Python FastAPI, thiết kế cơ sở dữ liệu PostgreSQL và triển khai dịch vụ trên Docker."),
            (rec_vng, "VNG Corporation", "Frontend Developer (React / Next.js)", "TP. Hồ Chí Minh", "FULL_TIME", "JUNIOR", 14, 22,
             ["React", "Next.js", "TypeScript", "Tailwind CSS"],
             "Xây dựng giao diện web hiện đại, tối ưu trải nghiệm người dùng và phối hợp cùng đội Backend tích hợp RESTful API."),
            (rec_viettel, "Viettel Digital", "Kỹ sư AI / LLM Engineer", "Hà Nội", "FULL_TIME", "MIDDLE", 25, 40,
             ["Python", "LLM", "NLP", "RAG", "FastAPI"],
             "Nghiên cứu và tích hợp mô hình ngôn ngữ lớn (LLM) vào hệ thống phân tích tài liệu và trợ lý ảo doanh nghiệp."),
            (rec_fpt, "FPT Software", "Thực tập sinh Backend Python (Có lương)", "Hà Nội", "INTERNSHIP", "INTERN", 5, 8,
             ["Python", "SQL", "Git", "FastAPI"],
             "Tham gia dự án thực tế cùng mentor giàu kinh nghiệm, được đào tạo chuyên sâu về FastAPI, PostgreSQL và quy trình Agile."),
            (rec_vng, "VNG Corporation", "Fullstack Developer (Python + React)", "TP. Hồ Chí Minh", "FULL_TIME", "MIDDLE", 20, 32,
             ["Python", "React", "TypeScript", "PostgreSQL", "Docker"],
             "Phát triển trọn gói các tính năng End-to-End từ giao diện React đến dịch vụ Backend Python và cơ sở dữ liệu."),
            (rec_viettel, "Viettel Digital", "Data Analyst (SQL & Power BI)", "Hà Nội", "FULL_TIME", "JUNIOR", 13, 20,
             ["SQL", "Python", "Power BI", "Excel"],
             "Khai thác dữ liệu hệ thống, xây dựng báo cáo trực quan và đề xuất phương án tối ưu hoạt động kinh doanh."),
            (rec_fpt, "FPT Software", "DevOps Engineer (Docker / Kubernetes)", "Đà Nẵng", "FULL_TIME", "MIDDLE", 22, 35,
             ["Docker", "Kubernetes", "CI/CD", "Linux"],
             "Xây dựng quy trình CI/CD tự động, giám sát hạ tầng cloud và đảm bảo độ ổn định 99.9% cho hệ thống production."),
            (rec_vng, "VNG Corporation", "Mobile Developer (Flutter / React Native)", "TP. Hồ Chí Minh", "REMOTE", "JUNIOR", 16, 26,
             ["Flutter", "Dart", "REST API", "Git"],
             "Phát triển ứng dụng di động đa nền tảng iOS/Android mượt mà, làm việc linh hoạt theo chế độ Remote."),
            (rec_viettel, "Viettel Digital", "QA / Automation Tester (Pytest & Playwright)", "Hà Nội", "FULL_TIME", "FRESHER", 10, 16,
             ["Python", "Pytest", "Playwright", "SQL"],
             "Thiết kế kịch bản kiểm thử, viết automation test cho Web & API để nâng cao chất lượng sản phẩm trước khi phát hành."),
            (rec_fpt, "FPT Software", "Business Analyst (Phần mềm & Hệ thống)", "Đà Nẵng", "FULL_TIME", "JUNIOR", 14, 22,
             ["SRS", "SQL", "Agile", "Figma"],
             "Thu thập yêu cầu khách hàng, viết đặc tả SRS/Use Case, thiết kế wireframe và phối hợp chặt chẽ cùng đội kỹ thuật."),
        ]

        jobs = []
        for rec, comp, title, loc, emp, lvl, smin, smax, skills, desc in job_specs:
            j = db.query(Job).filter(Job.recruiter_id == rec.id, Job.title == title).first()
            if not j:
                j = Job(
                    recruiter_id=rec.id,
                    company_name=comp,
                    title=title,
                    location=loc,
                    employment_type=emp,
                    level=lvl,
                    salary_min=smin,
                    salary_max=smax,
                    skills=skills,
                    description=desc,
                    requirements=f"Có kiến thức nền tảng vững về {', '.join(skills)}. Chủ động học hỏi và có tinh thần trách nhiệm cao.",
                    status=JobStatus.PUBLISHED.value,
                    expires_at=next_month,
                )
                db.add(j)
                db.flush()
            jobs.append(j)

        # 5. Tạo 6 Đơn ứng tuyển mẫu ở các trạng thái khác nhau
        sample_apps = [
            (candidates[0], resumes[0], jobs[0], ApplicationStatus.INTERVIEWING.value, 100, "Em rất yêu thích vị trí Python FastAPI tại FPT Software."),
            (candidates[0], resumes[0], jobs[4], ApplicationStatus.SCREENING.value, 75, "Mong muốn đóng góp vào hệ thống Fullstack của VNG."),
            (candidates[1], resumes[1], jobs[1], ApplicationStatus.OFFERED.value, 100, "Em có kinh nghiệm thực tế với React, Next.js và Tailwind."),
            (candidates[2], resumes[2], jobs[2], ApplicationStatus.HIRED.value, 100, "Định hướng phát triển chuyên sâu về LLM và RAG."),
            (candidates[3], resumes[3], jobs[5], ApplicationStatus.APPLIED.value, 100, "Em có thế mạnh về SQL, Python và Power BI."),
            (candidates[1], resumes[1], jobs[0], ApplicationStatus.REJECTED.value, 25, "Em muốn thử sức chuyển sang Backend."),
        ]

        for cand, res, job, st, score, cl in sample_apps:
            exists = (
                db.query(Application)
                .filter(Application.candidate_id == cand.id, Application.job_id == job.id)
                .first()
            )
            if not exists:
                app_obj = Application(
                    job_id=job.id,
                    candidate_id=cand.id,
                    resume_id=res.id,
                    resume_title=res.title,
                    resume_snapshot=copy.deepcopy(res.content),
                    cover_letter=cl,
                    status=st,
                    ai_match_score=score,
                )
                db.add(app_obj)
                db.flush()
                db.add(
                    ApplicationStatusHistory(
                        application_id=app_obj.id,
                        old_status=None,
                        new_status=st,
                        changed_by=cand.id,
                        note="Dữ liệu mẫu khởi tạo hệ thống",
                    )
                )

        db.commit()
        print("SEED DATA THANH CONG!")
        print("  - Admin     : admin@hireflow.vn / admin123")
        print("  - Recruiter : hr.fpt@hireflow.vn | hr.vng@hireflow.vn | hr.viettel@hireflow.vn (pass: 123456)")
        print("  - Candidate : an.nguyen@gmail.com | bich.tran@gmail.com | nam.le@gmail.com | linh.pham@gmail.com (pass: 123456)")
        print("  - Da nap 10 tin tuyen dung + 4 CV + 6 don ung tuyen mau!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()