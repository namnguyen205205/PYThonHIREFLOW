r"""
Bộ kiểm thử tự động (Integration & Business Logic Tests) cho HireFlow AI Backend.
Bám sát 12 kịch bản kiểm thử (TC-01 -> TC-12) và các quy tắc nghiệp vụ cốt lõi (BR-01 -> BR-12)
trong tài liệu SRS v1.1.

Chạy lệnh từ thư mục backend/:
    .\.venv\Scripts\pytest.exe -v
"""

import uuid
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.services import ai_service

client = TestClient(app)

TEST_EMAIL_DOMAIN = "@pytest.hireflow.local"


def _unique_email(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}{TEST_EMAIL_DOMAIN}"


def _register_and_login(
    prefix: str, role: str = "CANDIDATE", password: str = "123456", company_name: str | None = None
) -> tuple[str, dict]:
    email = _unique_email(prefix)
    reg_payload = {
        "email": email,
        "password": password,
        "full_name": f"Test {prefix}",
        "role": role,
        "company_name": company_name,
    }
    reg_res = client.post("/api/v1/auth/register", json=reg_payload)
    assert reg_res.status_code == 201, reg_res.text

    login_res = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert login_res.status_code == 200, login_res.text
    token = login_res.json()["access_token"]
    return token, login_res.json()["user"]


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _sample_resume_payload(title: str = "CV Test Python", summary: str = "Kỹ sư Backend Python FastAPI"):
    return {
        "title": title,
        "template_code": "classic",
        "is_default": True,
        "content": {
            "profile": {
                "name": "Ứng viên Test",
                "email": "test@example.com",
                "phone": "0912345678",
                "url": "github.com/test",
                "location": "Hà Nội",
                "summary": summary,
            },
            "workExperiences": [
                {
                    "company": "FPT Software",
                    "jobTitle": "Backend Developer",
                    "date": "2025 - Hiện tại",
                    "descriptions": ["Xây dựng API với Python FastAPI và PostgreSQL"],
                }
            ],
            "educations": [
                {
                    "school": "Đại học Bách Khoa",
                    "degree": "Kỹ sư CNTT",
                    "date": "2021 - 2025",
                    "gpa": "3.6",
                    "descriptions": [],
                }
            ],
            "projects": [],
            "skills": {
                "featuredSkills": [{"skill": "Python", "rating": 5}],
                "descriptions": ["Python, FastAPI, PostgreSQL, Docker"],
            },
            "custom": {"descriptions": []},
        },
    }


def _sample_job_payload(
    title: str = "Backend Python Developer",
    status_val: str = "PUBLISHED",
    skills: list[str] | None = None,
):
    return {
        "title": title,
        "company_name": "Công ty Test Tech",
        "location": "Hà Nội",
        "employment_type": "FULL_TIME",
        "level": "JUNIOR",
        "salary_min": 15,
        "salary_max": 25,
        "description": "Phát triển hệ thống Backend FastAPI chuyên nghiệp và bảo mật.",
        "skills": ["Python", "FastAPI"] if skills is None else skills,
        "status": status_val,
    }


@pytest.fixture(scope="module", autouse=True)
def cleanup_test_records():
    """Tự động dọn sạch user test sau khi chạy xong — không đụng vào dữ liệu mẫu của hệ thống."""
    yield
    db = SessionLocal()
    try:
        db.query(User).filter(User.email.like(f"%{TEST_EMAIL_DOMAIN}")).delete(
            synchronize_session=False
        )
        db.commit()
    finally:
        db.close()


# ==============================================================================
# TC-01: Đăng ký email đã tồn tại (+ chuẩn hóa chữ thường BR-01)
# ==============================================================================
def test_tc01_register_duplicate_email():
    email = _unique_email("tc01")
    payload = {
        "email": email,
        "password": "password123",
        "full_name": "Nguyễn Test",
        "role": "CANDIDATE",
    }
    res1 = client.post("/api/v1/auth/register", json=payload)
    assert res1.status_code == 201

    # Thử đăng ký lại bằng email viết hoa -> vẫn phải bị chặn (BR-01)
    payload_upper = {**payload, "email": email.upper()}
    res2 = client.post("/api/v1/auth/register", json=payload_upper)
    assert res2.status_code == 400
    assert "đã được đăng ký" in res2.json()["detail"].lower()


# ==============================================================================
# TC-02: Candidate truy cập endpoint Admin -> 403 Forbidden
# ==============================================================================
def test_tc02_candidate_access_admin_forbidden():
    cand_token, _ = _register_and_login("tc02_cand", role="CANDIDATE")
    res_stats = client.get("/api/v1/admin/statistics", headers=_auth_header(cand_token))
    res_users = client.get("/api/v1/admin/users", headers=_auth_header(cand_token))

    assert res_stats.status_code == 403
    assert res_users.status_code == 403


# ==============================================================================
# TC-03: Recruiter sửa tin tuyển dụng của công ty/recruiter khác -> 403 Forbidden
# ==============================================================================
def test_tc03_recruiter_edit_other_recruiter_job_forbidden():
    rec1_token, _ = _register_and_login("tc03_rec1", role="RECRUITER", company_name="Công ty A")
    rec2_token, _ = _register_and_login("tc03_rec2", role="RECRUITER", company_name="Công ty B")

    job_res = client.post(
        "/api/v1/jobs", json=_sample_job_payload(), headers=_auth_header(rec1_token)
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]

    # Recruiter 2 cố tình sửa tin của Recruiter 1
    patch_res = client.patch(
        f"/api/v1/jobs/{job_id}",
        json={"title": "Tiêu đề bị sửa trái phép"},
        headers=_auth_header(rec2_token),
    )
    assert patch_res.status_code == 403


# ==============================================================================
# TC-04: AI tạo bản nháp CV từ dữ liệu hợp lệ -> trả đúng schema
# ==============================================================================
def test_tc04_ai_generate_resume_valid_schema():
    cand_token, _ = _register_and_login("tc04_cand", role="CANDIDATE")
    res = client.post(
        "/api/v1/ai/resume/generate",
        json={
            "target_role": "Backend Developer (Python FastAPI)",
            "raw_profile_info": "Tôi là Nguyễn Văn An, sinh viên năm 4 CNTT biết Python, FastAPI, PostgreSQL và Docker.",
        },
        headers=_auth_header(cand_token),
    )
    assert res.status_code == 200
    body = res.json()
    assert "draft_content" in body
    assert "profile" in body["draft_content"]
    assert "skills" in body["draft_content"]


# ==============================================================================
# TC-05: AI trả JSON sai cấu trúc -> từ chối, không lưu rác, trả 502 rõ ràng
# ==============================================================================
def test_tc05_ai_invalid_json_rejected(monkeypatch):
    cand_token, _ = _register_and_login("tc05_cand", role="CANDIDATE")

    # Giả lập đã có API key và provider Gemini trả về JSON hỏng
    monkeypatch.setattr(ai_service.settings, "GEMINI_API_KEY", "fake_key_for_test")

    class FakeBrokenResponse:
        status_code = 200

        def json(self):
            return {
                "candidates": [
                    {"content": {"parts": [{"text": "DAY KHONG PHAI JSON HOP LE {{{"}]}}
                ]
            }

    monkeypatch.setattr(ai_service.requests, "post", lambda *args, **kwargs: FakeBrokenResponse())

    res = client.post(
        "/api/v1/ai/resume/generate",
        json={
            "target_role": "Backend Developer",
            "raw_profile_info": "Thông tin kiểm thử trường hợp AI trả JSON sai cấu trúc chuẩn.",
        },
        headers=_auth_header(cand_token),
    )
    assert res.status_code == 502
    assert "json" in res.json()["detail"].lower()


# ==============================================================================
# TC-06: Ứng viên CRUD CV của chính mình & tự động tăng version
# ==============================================================================
def test_tc06_candidate_manage_own_resume_and_version():
    cand_token, _ = _register_and_login("tc06_cand", role="CANDIDATE")

    # Tạo mới
    create_res = client.post(
        "/api/v1/resumes", json=_sample_resume_payload(), headers=_auth_header(cand_token)
    )
    assert create_res.status_code == 201
    resume_id = create_res.json()["id"]
    assert create_res.json()["version"] == 1

    # Cập nhật nội dung -> version phải tăng lên 2
    updated_payload = _sample_resume_payload(summary="Nội dung đã cập nhật v2")
    update_res = client.put(
        f"/api/v1/resumes/{resume_id}",
        json={"content": updated_payload["content"]},
        headers=_auth_header(cand_token),
    )
    assert update_res.status_code == 200
    assert update_res.json()["version"] == 2

    # Xóa CV
    del_res = client.delete(f"/api/v1/resumes/{resume_id}", headers=_auth_header(cand_token))
    assert del_res.status_code == 204


# ==============================================================================
# TC-07: Ứng viên truy cập CV của người khác -> 403 Forbidden
# ==============================================================================
def test_tc07_candidate_access_other_resume_forbidden():
    cand1_token, _ = _register_and_login("tc07_c1", role="CANDIDATE")
    cand2_token, _ = _register_and_login("tc07_c2", role="CANDIDATE")

    r = client.post(
        "/api/v1/resumes", json=_sample_resume_payload(), headers=_auth_header(cand1_token)
    )
    resume_id = r.json()["id"]

    # Ứng viên 2 cố đọc hoặc xóa CV của Ứng viên 1
    assert client.get(f"/api/v1/resumes/{resume_id}", headers=_auth_header(cand2_token)).status_code == 403
    assert client.delete(f"/api/v1/resumes/{resume_id}", headers=_auth_header(cand2_token)).status_code == 403


# ==============================================================================
# TC-08: Ứng tuyển vào job đã CLOSED -> bị từ chối 400 (BR-04)
# ==============================================================================
def test_tc08_apply_closed_job_rejected():
    rec_token, _ = _register_and_login("tc08_rec", role="RECRUITER")
    cand_token, _ = _register_and_login("tc08_cand", role="CANDIDATE")

    job_id = client.post(
        "/api/v1/jobs",
        json=_sample_job_payload(status_val="CLOSED"),
        headers=_auth_header(rec_token),
    ).json()["id"]

    resume_id = client.post(
        "/api/v1/resumes", json=_sample_resume_payload(), headers=_auth_header(cand_token)
    ).json()["id"]

    apply_res = client.post(
        f"/api/v1/jobs/{job_id}/applications",
        json={"resume_id": resume_id},
        headers=_auth_header(cand_token),
    )
    assert apply_res.status_code == 400


# ==============================================================================
# TC-09: Ứng tuyển cùng một job lần thứ 2 -> bị chặn trùng (BR-05)
# ==============================================================================
def test_tc09_apply_same_job_twice_rejected():
    rec_token, _ = _register_and_login("tc09_rec", role="RECRUITER")
    cand_token, _ = _register_and_login("tc09_cand", role="CANDIDATE")

    job_id = client.post(
        "/api/v1/jobs", json=_sample_job_payload(), headers=_auth_header(rec_token)
    ).json()["id"]
    resume_id = client.post(
        "/api/v1/resumes", json=_sample_resume_payload(), headers=_auth_header(cand_token)
    ).json()["id"]

    first = client.post(
        f"/api/v1/jobs/{job_id}/applications",
        json={"resume_id": resume_id},
        headers=_auth_header(cand_token),
    )
    assert first.status_code == 201

    second = client.post(
        f"/api/v1/jobs/{job_id}/applications",
        json={"resume_id": resume_id},
        headers=_auth_header(cand_token),
    )
    assert second.status_code == 400


# ==============================================================================
# TC-10 + BR-06: Chuyển trạng thái theo State Machine, ghi History & CV Snapshot bất biến
# ==============================================================================
def test_tc10_and_br06_state_machine_history_and_immutable_cv_snapshot():
    rec_token, _ = _register_and_login("tc10_rec", role="RECRUITER")
    cand_token, _ = _register_and_login("tc10_cand", role="CANDIDATE")

    job_id = client.post(
        "/api/v1/jobs", json=_sample_job_payload(), headers=_auth_header(rec_token)
    ).json()["id"]

    original_summary = "Tóm tắt bản gốc tại thời điểm nộp đơn"
    resume_id = client.post(
        "/api/v1/resumes",
        json=_sample_resume_payload(summary=original_summary),
        headers=_auth_header(cand_token),
    ).json()["id"]

    # 1. Ứng viên nộp đơn
    app_res = client.post(
        f"/api/v1/jobs/{job_id}/applications",
        json={"resume_id": resume_id},
        headers=_auth_header(cand_token),
    )
    assert app_res.status_code == 201
    app_id = app_res.json()["id"]
    assert len(app_res.json()["history"]) == 1

    # 2. Ứng viên sửa nội dung CV gốc sau khi nộp -> Kiểm tra BR-06 Snapshot bất biến!
    modified_content = _sample_resume_payload(summary="Nội dung mới bị sửa sau khi nộp")["content"]
    client.put(
        f"/api/v1/resumes/{resume_id}",
        json={"content": modified_content},
        headers=_auth_header(cand_token),
    )
    snap_res = client.get(
        f"/api/v1/recruiter/applications/{app_id}/resume",
        headers=_auth_header(rec_token),
    )
    assert snap_res.status_code == 200
    assert snap_res.json()["resume_snapshot"]["profile"]["summary"] == original_summary

    # 3. Recruiter chuyển trạng thái hợp lệ: APPLIED -> INTERVIEWING -> OFFERED -> HIRED
    for next_status in ["INTERVIEWING", "OFFERED", "HIRED"]:
        st_res = client.patch(
            f"/api/v1/recruiter/applications/{app_id}/status",
            json={"status": next_status, "note": f"Chuyển sang {next_status}"},
            headers=_auth_header(rec_token),
        )
        assert st_res.status_code == 200
        assert st_res.json()["status"] == next_status

    # Tổng lịch sử phải có 4 bản ghi (APPLIED + 3 lần chuyển)
    assert len(st_res.json()["history"]) == 4

    # 4. Cố tình nhảy ngược trạng thái trái State Machine (HIRED -> SCREENING) -> phải báo lỗi 400
    illegal_res = client.patch(
        f"/api/v1/recruiter/applications/{app_id}/status",
        json={"status": "SCREENING"},
        headers=_auth_header(rec_token),
    )
    assert illegal_res.status_code == 400


# ==============================================================================
# TC-11: Candidate chỉ thấy đơn ứng tuyển của chính mình
# ==============================================================================
def test_tc11_candidate_only_sees_own_applications():
    rec_token, _ = _register_and_login("tc11_rec", role="RECRUITER")
    cand1_token, _ = _register_and_login("tc11_c1", role="CANDIDATE")
    cand2_token, _ = _register_and_login("tc11_c2", role="CANDIDATE")

    job_id = client.post(
        "/api/v1/jobs", json=_sample_job_payload(), headers=_auth_header(rec_token)
    ).json()["id"]
    resume_id = client.post(
        "/api/v1/resumes", json=_sample_resume_payload(), headers=_auth_header(cand1_token)
    ).json()["id"]

    client.post(
        f"/api/v1/jobs/{job_id}/applications",
        json={"resume_id": resume_id},
        headers=_auth_header(cand1_token),
    )

    # Candidate 1 thấy 1 đơn; Candidate 2 thấy 0 đơn
    apps_c1 = client.get("/api/v1/candidates/me/applications", headers=_auth_header(cand1_token)).json()
    apps_c2 = client.get("/api/v1/candidates/me/applications", headers=_auth_header(cand2_token)).json()
    assert len(apps_c1) == 1
    assert len(apps_c2) == 0


# ==============================================================================
# TC-12: AI Matching với job không khai báo kỹ năng -> không lỗi hệ thống
# ==============================================================================
def test_tc12_ai_matching_job_without_skills_no_error():
    rec_token, _ = _register_and_login("tc12_rec", role="RECRUITER")
    cand_token, _ = _register_and_login("tc12_cand", role="CANDIDATE")

    job_id = client.post(
        "/api/v1/jobs",
        json=_sample_job_payload(skills=[]),
        headers=_auth_header(rec_token),
    ).json()["id"]

    res = client.post(
        "/api/v1/ai/resume/analyze",
        json={
            "resume_content": _sample_resume_payload()["content"],
            "job_id": job_id,
        },
        headers=_auth_header(cand_token),
    )
    assert res.status_code == 200
    assert 0 <= res.json()["score"] <= 100
