import json
import re
import requests
from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.job import Job
from app.schemas.ai import (
    AnalyzeMatchRequest,
    AnalyzeMatchResponse,
    GenerateResumeRequest,
    GenerateResumeResponse,
    ImproveTextRequest,
    ImproveTextResponse,
)
from app.schemas.resume import ResumeContentSchema

GEMINI_MODEL = "gemini-2.5-flash"
GEMINI_ENDPOINT = (
    f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
)


def _call_gemini_json(prompt: str) -> dict:
    """Gọi Gemini API ép trả JSON, có timeout và bắt lỗi an toàn (NFR-05, NFR-06)."""
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }
    try:
        resp = requests.post(
            f"{GEMINI_ENDPOINT}?key={settings.GEMINI_API_KEY}",
            json=payload,
            timeout=30,
        )
    except requests.Timeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Dịch vụ AI phản hồi quá thời gian cho phép. Vui lòng thử lại.",
        )
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Không thể kết nối tới nhà cung cấp AI: {exc}",
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Lỗi từ nhà cung cấp AI (HTTP {resp.status_code}). Kiểm tra lại GEMINI_API_KEY.",
        )

    try:
        raw_text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
        # Phòng trường hợp AI vẫn bọc trong ```json ... ```
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_text.strip())
        return json.loads(cleaned)
    except (KeyError, IndexError, json.JSONDecodeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI trả về dữ liệu không đúng cấu trúc JSON hợp lệ (TC-05).",
        )


# --- 1. Tối ưu 1 mục trên CV (Summary / Experience / Skills) ---
def improve_resume_section(data: ImproveTextRequest) -> ImproveTextResponse:
    if not settings.GEMINI_API_KEY:
        # Chế độ Fallback khi chưa điền GEMINI_API_KEY vào .env
        if data.field_type == "summary":
            text = (
                f"Ứng viên vị trí {data.target_role} với tư duy giải quyết vấn đề rõ ràng, "
                "chủ động học hỏi công nghệ mới và tập trung xây dựng sản phẩm chất lượng, ổn định."
            )
            return ImproveTextResponse(improved_text=text, bullets=[], mode="fallback")
        if data.field_type == "skills":
            bullets = [
                "Ngôn ngữ lập trình: Python, TypeScript, JavaScript, SQL",
                "Framework: FastAPI, React, Next.js, SQLAlchemy",
                "Cơ sở dữ liệu & Công cụ: PostgreSQL, Git, Docker, Postman",
            ]
            return ImproveTextResponse(
                improved_text="\n".join(bullets), bullets=bullets, mode="fallback"
            )
        # experience
        lines = [line.strip("-• ").strip() for line in data.current_text.splitlines() if line.strip()]
        if not lines:
            lines = [f"Tham gia phát triển và tối ưu các chức năng cốt lõi cho vị trí {data.target_role}."]
        polished = [
            f"Triển khai và tối ưu {line}, đảm bảo code sạch, dễ bảo trì và đúng tiến độ."
            for line in lines
        ]
        return ImproveTextResponse(
            improved_text="\n".join(polished), bullets=polished, mode="fallback"
        )

    prompt = f"""
Bạn là chuyên gia tuyển dụng và viết CV chuẩn ATS bằng tiếng Việt.
Quy tắc BẮT BUỘC (BR-07): KHÔNG ĐƯỢC tự bịa thêm tên công ty, bằng cấp, thời gian làm việc hoặc số liệu không có trong dữ liệu đầu vào.
Vị trí mục tiêu: {data.target_role}
Mục cần tối ưu: {data.field_type}
Nội dung hiện tại của ứng viên:
\"\"\"{data.current_text}\"\"\"

Hãy viết lại chuyên nghiệp, súc tích, chuẩn ATS bằng tiếng Việt.
Trả về ĐÚNG JSON theo cấu trúc:
{{
  "improved_text": "chuỗi văn bản đã tối ưu",
  "bullets": ["gạch đầu dòng 1", "gạch đầu dòng 2"]
}}
(Nếu field_type là "summary" thì để "bullets": []).
"""
    result = _call_gemini_json(prompt)
    try:
        return ImproveTextResponse(
            improved_text=str(result.get("improved_text", "")),
            bullets=[str(b) for b in result.get("bullets", [])],
            mode="gemini",
        )
    except ValidationError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Kết quả từ AI không khớp định dạng yêu cầu.",
        )


# --- 2. AI Tạo bản nháp CV hoàn chỉnh (UC-05 / FR-09) ---
def generate_resume_draft(data: GenerateResumeRequest) -> GenerateResumeResponse:
    if not settings.GEMINI_API_KEY:
        draft = ResumeContentSchema(
            profile={
                "name": "Ứng viên HireFlow",
                "email": "",
                "phone": "",
                "url": "",
                "location": "Việt Nam",
                "summary": f"Ứng viên định hướng {data.target_role}. Dữ liệu tóm tắt từ hồ sơ: {data.raw_profile_info[:200]}",
            },
            workExperiences=[],
            educations=[],
            projects=[
                {
                    "project": f"Dự án liên quan đến {data.target_role}",
                    "date": "2026",
                    "descriptions": [data.raw_profile_info[:250]],
                }
            ],
            skills={
                "featuredSkills": [{"skill": "Python", "rating": 4}, {"skill": "SQL", "rating": 4}],
                "descriptions": ["Vui lòng thêm GEMINI_API_KEY vào file .env để AI tự trích xuất đầy đủ kỹ năng từ mô tả của bạn."],
            },
        )
        return GenerateResumeResponse(draft_content=draft, mode="fallback")

    jd_section = f"\nJD công việc mục tiêu (chỉ dùng để nhấn mạnh từ khóa phù hợp):\n{data.job_description}" if data.job_description else ""
    prompt = f"""
Bạn là chuyên gia tạo CV chuẩn ATS bằng tiếng Việt cho nền tảng HireFlow AI.
QUY TẮC TUYỆT ĐỐI (BR-07):
- CHỈ sử dụng thông tin có thật trong phần "Thông tin ứng viên" bên dưới.
- TUYỆT ĐỐI KHÔNG tự bịa thêm tên trường, bằng cấp, tên công ty, ngày tháng, chứng chỉ hay thành tựu không tồn tại. Thông tin nào thiếu thì để chuỗi rỗng "".

Vị trí mục tiêu: {data.target_role}
Thông tin ứng viên cung cấp:
\"\"\"{data.raw_profile_info}\"\"\"
{jd_section}

Hãy trả về ĐÚNG JSON theo đúng cấu trúc schema sau:
{{
  "profile": {{"name": "", "email": "", "phone": "", "url": "", "summary": "", "location": ""}},
  "workExperiences": [{{"company": "", "jobTitle": "", "date": "", "descriptions": [""]}}],
  "educations": [{{"school": "", "degree": "", "date": "", "gpa": "", "descriptions": [""]}}],
  "projects": [{{"project": "", "date": "", "descriptions": [""]}}],
  "skills": {{
    "featuredSkills": [{{"skill": "", "rating": 4}}],
    "descriptions": [""]
  }},
  "custom": {{"descriptions": []}}
}}
"""
    result = _call_gemini_json(prompt)
    try:
        validated_draft = ResumeContentSchema.model_validate(result)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Bản nháp AI sinh ra sai cấu trúc chuẩn (TC-05): {exc.errors()}",
        )

    return GenerateResumeResponse(draft_content=validated_draft, mode="gemini")


# --- 3. Phân tích CV & So khớp Job (FR-12 / FR-21 / UC-16) ---
def analyze_and_match(db: Session, data: AnalyzeMatchRequest) -> AnalyzeMatchResponse:
    job_skills: list[str] = []
    jd_text = data.job_description or ""

    if data.job_id:
        job = db.query(Job).filter(Job.id == data.job_id).first()
        if not job:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy tin tuyển dụng để so khớp.")
        job_skills = job.skills or []
        jd_text = f"Vị trí: {job.title}\nCông ty: {job.company_name}\nKỹ năng yêu cầu: {', '.join(job_skills)}\nMô tả: {job.description}\nYêu cầu: {job.requirements or ''}"

    resume_dict = data.resume_content.model_dump()

    if not settings.GEMINI_API_KEY:
        resume_str = json.dumps(resume_dict, ensure_ascii=False).lower()
        matched = [s for s in job_skills if s.strip() and s.lower() in resume_str]
        missing = [s for s in job_skills if s.strip() and s.lower() not in resume_str]

        strengths, weaknesses, suggestions = [], [], []
        if resume_dict["profile"].get("summary"):
            strengths.append("Đã có phần giới thiệu / mục tiêu nghề nghiệp rõ ràng.")
        else:
            weaknesses.append("Thiếu phần mục tiêu nghề nghiệp (Summary).")
            suggestions.append("Bổ sung 2-3 câu tóm tắt thế mạnh và vị trí mong muốn.")

        if resume_dict.get("workExperiences") or resume_dict.get("projects"):
            strengths.append("Có kinh nghiệm làm việc hoặc dự án thực tế chứng minh năng lực.")
        else:
            weaknesses.append("Chưa có mục Kinh nghiệm làm việc hoặc Dự án tiêu biểu.")
            suggestions.append("Thêm ít nhất 1-2 dự án cá nhân hoặc đồ án có nêu rõ công nghệ và kết quả.")

        if missing:
            weaknesses.append(f"Thiếu một số kỹ năng có trong JD: {', '.join(missing)}.")
            suggestions.append("Nếu bạn đã có kinh nghiệm với các kỹ năng còn thiếu, hãy bổ sung từ khóa tương ứng vào CV.")

        if job_skills:
            score = round((len(matched) / len(job_skills)) * 100)
        else:
            # Đánh giá độ đầy đủ CV nếu không có kỹ năng JD (TC-12)
            completeness = 20
            if resume_dict["profile"].get("name") and resume_dict["profile"].get("email"):
                completeness += 20
            if resume_dict["profile"].get("summary"):
                completeness += 15
            if resume_dict.get("educations"):
                completeness += 15
            if resume_dict.get("workExperiences") or resume_dict.get("projects"):
                completeness += 15
            if resume_dict["skills"].get("descriptions"):
                completeness += 15
            score = completeness

        return AnalyzeMatchResponse(
            score=score,
            matched_skills=matched,
            missing_skills=missing,
            strengths=strengths or ["Bố cục CV cơ bản đạt chuẩn ATS."],
            weaknesses=weaknesses,
            suggestions=suggestions or ["Bổ sung thêm số liệu cụ thể cho các thành tựu để CV nổi bật hơn."],
            mode="fallback",
        )

    prompt = f"""
Bạn là chuyên gia đánh giá CV và so khớp việc làm (ATS & HR) bằng tiếng Việt.
Quy tắc (BR-09): Chỉ phân tích khách quan, giải thích rõ ràng, không đưa ra kết luận loại bỏ ứng viên.

Dữ liệu CV ứng viên (JSON):
{json.dumps(resume_dict, ensure_ascii=False)}

Thông tin JD công việc (có thể trống nếu chỉ phân tích độ đầy đủ CV):
\"\"\"{jd_text}\"\"\"

Hãy đánh giá và trả về ĐÚNG JSON theo cấu trúc:
{{
  "score": 75,
  "matched_skills": ["kỹ năng khớp"],
  "missing_skills": ["kỹ năng còn thiếu so với JD"],
  "strengths": ["điểm mạnh 1", "điểm mạnh 2"],
  "weaknesses": ["điểm yếu / thiếu sót 1"],
  "suggestions": ["gợi ý cải thiện cụ thể 1", "gợi ý 2"]
}}
"""
    result = _call_gemini_json(prompt)
    try:
        return AnalyzeMatchResponse(
            score=max(0, min(100, int(result.get("score", 0)))),
            matched_skills=[str(x) for x in result.get("matched_skills", [])],
            missing_skills=[str(x) for x in result.get("missing_skills", [])],
            strengths=[str(x) for x in result.get("strengths", [])],
            weaknesses=[str(x) for x in result.get("weaknesses", [])],
            suggestions=[str(x) for x in result.get("suggestions", [])],
            mode="gemini",
        )
    except (ValidationError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Kết quả phân tích từ AI không đúng cấu trúc chuẩn.",
        )