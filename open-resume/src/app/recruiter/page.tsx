"use client";
import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import {
  UserGroupIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { apiFetch, AuthUser, getStoredUser } from "lib/api";
import type { Resume } from "lib/redux/types";

type ApplicationStatus =
  | "APPLIED"
  | "SCREENING"
  | "INTERVIEWING"
  | "OFFERED"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

interface RecruiterJob {
  id: string;
  title: string;
  company_name: string;
  location: string;
  employment_type: string;
  level: string;
  salary_min: number | null;
  salary_max: number | null;
  skills: string[];
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  created_at: string;
}

interface CandidateApplication {
  id: string;
  job_id: string;
  job_title: string | null;
  candidate_name: string | null;
  candidate_email: string | null;
  resume_title: string;
  cover_letter: string | null;
  status: ApplicationStatus;
  ai_match_score: number | null;
  applied_at: string;
}

interface ResumeSnapshotData {
  application_id: string;
  resume_title: string;
  candidate_name: string | null;
  candidate_email: string | null;
  applied_at: string;
  resume_snapshot: Resume;
}

const NEXT_ACTIONS: Record<
  ApplicationStatus,
  Array<{ status: ApplicationStatus; label: string; style: string }>
> = {
  APPLIED: [
    { status: "SCREENING", label: "Sàng lọc", style: "bg-amber-50 text-amber-700 hover:bg-amber-100" },
    { status: "INTERVIEWING", label: "Hẹn PV", style: "bg-purple-50 text-purple-700 hover:bg-purple-100" },
    { status: "REJECTED", label: "Loại", style: "bg-rose-50 text-rose-700 hover:bg-rose-100" },
  ],
  SCREENING: [
    { status: "INTERVIEWING", label: "Hẹn PV", style: "bg-purple-50 text-purple-700 hover:bg-purple-100" },
    { status: "OFFERED", label: "Offer", style: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
    { status: "REJECTED", label: "Loại", style: "bg-rose-50 text-rose-700 hover:bg-rose-100" },
  ],
  INTERVIEWING: [
    { status: "OFFERED", label: "Gửi Offer", style: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
    { status: "REJECTED", label: "Loại", style: "bg-rose-50 text-rose-700 hover:bg-rose-100" },
  ],
  OFFERED: [
    { status: "HIRED", label: "Trúng tuyển", style: "bg-green-100 text-green-800 hover:bg-green-200" },
    { status: "REJECTED", label: "Từ chối", style: "bg-rose-50 text-rose-700 hover:bg-rose-100" },
  ],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export default function RecruiterPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<"applications" | "jobs">("applications");
  const [jobs, setJobs] = useState<RecruiterJob[]>([]);
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal tạo Job mới
  const [showJobModal, setShowJobModal] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Hà Nội");
  const [employmentType, setEmploymentType] = useState("FULL_TIME");
  const [level, setLevel] = useState("JUNIOR");
  const [salaryMin, setSalaryMin] = useState("15");
  const [salaryMax, setSalaryMax] = useState("25");
  const [skillsInput, setSkillsInput] = useState("Python, FastAPI, PostgreSQL, Docker");
  const [description, setDescription] = useState("");
  const [creatingJob, setCreatingJob] = useState(false);
  const [jobError, setJobError] = useState("");

  // Modal xem CV Snapshot
  const [snapshot, setSnapshot] = useState<ResumeSnapshotData | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobList, appList] = await Promise.all([
        apiFetch<RecruiterJob[]>("/jobs/recruiter/me"),
        apiFetch<CandidateApplication[]>("/recruiter/applications"),
      ]);
      setJobs(jobList);
      setApplications(appList);
    } catch {
      // Bỏ qua nếu chưa đúng role
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    if (u && u.role === "RECRUITER") {
      loadData();
    } else {
      setLoading(false);
    }
  }, []);

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingJob(true);
    setJobError("");
    try {
      const skills = skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch("/jobs", {
        method: "POST",
        body: JSON.stringify({
          title,
          location,
          employment_type: employmentType,
          level,
          salary_min: salaryMin ? Number(salaryMin) : null,
          salary_max: salaryMax ? Number(salaryMax) : null,
          skills,
          description,
          status: "PUBLISHED",
        }),
      });
      setShowJobModal(false);
      setTitle("");
      setDescription("");
      await loadData();
    } catch (err: any) {
      setJobError(err.message || "Không thể đăng tin tuyển dụng.");
    } finally {
      setCreatingJob(false);
    }
  };

  const handleToggleJobStatus = async (job: RecruiterJob) => {
    const nextStatus = job.status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
    try {
      await apiFetch(`/jobs/${job.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadData();
    } catch (err: any) {
      alert(err.message || "Không thể cập nhật trạng thái tin.");
    }
  };

  const handleUpdateAppStatus = async (
    appId: string,
    newStatus: ApplicationStatus
  ) => {
    try {
      await apiFetch(`/recruiter/applications/${appId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await loadData();
    } catch (err: any) {
      alert(err.message || "Chuyển trạng thái thất bại.");
    }
  };

  const handleViewSnapshot = async (appId: string) => {
    try {
      const data = await apiFetch<ResumeSnapshotData>(
        `/recruiter/applications/${appId}/resume`
      );
      setSnapshot(data);
    } catch (err: any) {
      alert(err.message || "Không thể tải CV ứng viên.");
    }
  };

  const getStatusBadge = (status: ApplicationStatus) => {
    const map: Record<ApplicationStatus, { text: string; cls: string }> = {
      APPLIED: { text: "Mới nộp", cls: "bg-blue-100 text-blue-800" },
      SCREENING: { text: "Đang sàng lọc", cls: "bg-amber-100 text-amber-800" },
      INTERVIEWING: { text: "Phỏng vấn", cls: "bg-purple-100 text-purple-800" },
      OFFERED: { text: "Đã gửi Offer", cls: "bg-emerald-100 text-emerald-800" },
      HIRED: { text: "Trúng tuyển", cls: "bg-green-100 text-green-800" },
      REJECTED: { text: "Từ chối", cls: "bg-rose-100 text-rose-800" },
      WITHDRAWN: { text: "Đã rút đơn", cls: "bg-gray-100 text-gray-600" },
    };
    const item = map[status];
    return (
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}
      >
        {item.text}
      </span>
    );
  };

  if (!user || user.role !== "RECRUITER") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-gray-900">
            Khu vực dành cho Nhà tuyển dụng
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Vui lòng đăng nhập hoặc đăng ký tài khoản vai trò{" "}
            <b>Nhà tuyển dụng (Recruiter)</b> để đăng tin và quản lý hồ sơ ứng viên.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Đăng ký Recruiter
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-gray-200 pb-5 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Bảng Quản Lý Tuyển Dụng
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Đăng tin tuyển dụng, xem CV Snapshot và xét duyệt ứng viên
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowJobModal(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-700"
          >
            <PlusIcon className="h-4 w-4" />
            Đăng tin tuyển dụng mới
          </button>
        </div>

        {/* Thẻ KPI thật từ PostgreSQL */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
              <BriefcaseIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Tin đang mở tuyển</p>
              <p className="text-2xl font-bold text-gray-900">
                {jobs.filter((j) => j.status === "PUBLISHED").length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="rounded-lg bg-purple-50 p-3 text-purple-600">
              <UserGroupIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Tổng hồ sơ đã nhận</p>
              <p className="text-2xl font-bold text-gray-900">
                {applications.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
              <CheckCircleIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Đang phỏng vấn / Offer</p>
              <p className="text-2xl font-bold text-gray-900">
                {
                  applications.filter((a) =>
                    ["INTERVIEWING", "OFFERED", "HIRED"].includes(a.status)
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        {/* Chuyển Tab */}
        <div className="mb-5 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("applications")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "applications"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 ring-1 ring-gray-200"
            }`}
          >
            Hồ sơ ứng tuyển ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("jobs")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "jobs"
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 ring-1 ring-gray-200"
            }`}
          >
            Tin tuyển dụng của tôi ({jobs.length})
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">
            Đang tải dữ liệu...
          </p>
        ) : tab === "applications" ? (
          /* Bảng hồ sơ ứng viên */
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 font-semibold text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Ứng viên</th>
                    <th className="px-6 py-3.5">Vị trí ứng tuyển</th>
                    <th className="px-6 py-3.5">Ngày nộp</th>
                    <th className="px-6 py-3.5">Độ khớp AI</th>
                    <th className="px-6 py-3.5">Trạng thái</th>
                    <th className="px-6 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {applications.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-10 text-center text-sm text-gray-500"
                      >
                        Chưa có ứng viên nào nộp hồ sơ vào các tin của bạn.
                      </td>
                    </tr>
                  ) : (
                    applications.map((app) => (
                      <tr key={app.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-900">
                            {app.candidate_name || "Ứng viên"}
                          </div>
                          <div className="text-xs text-gray-500">
                            {app.candidate_email}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-800">
                          {app.job_title}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-500">
                          {new Date(app.applied_at).toLocaleDateString("vi-VN")}
                        </td>
                        <td className="px-6 py-4">
                          {app.ai_match_score !== null ? (
                            <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">
                              ✨ {app.ai_match_score}% Match
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(app.status)}</td>
                        <td className="space-x-1.5 px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleViewSnapshot(app.id)}
                            className="inline-flex items-center gap-1 rounded bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                          >
                            <DocumentTextIcon className="h-3.5 w-3.5" />
                            Xem CV
                          </button>
                          {NEXT_ACTIONS[app.status].map((action) => (
                            <button
                              key={action.status}
                              type="button"
                              onClick={() =>
                                handleUpdateAppStatus(app.id, action.status)
                              }
                              className={`rounded px-2.5 py-1 text-xs font-semibold ${action.style}`}
                            >
                              {action.label}
                            </button>
                          ))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Danh sách Tin tuyển dụng của Recruiter */
          <div className="grid gap-4">
            {jobs.length === 0 ? (
              <p className="rounded-xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
                Bạn chưa đăng tin tuyển dụng nào. Bấm nút <b>+ Đăng tin tuyển dụng mới</b> ở góc trên nhé!
              </p>
            ) : (
              jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-gray-900">
                        {job.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          job.status === "PUBLISHED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-200 text-gray-700"
                        }`}
                      >
                        {job.status === "PUBLISHED" ? "Đang tuyển" : "Đã đóng"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {job.location} • {job.level} • Kỹ năng:{" "}
                      {job.skills.join(", ") || "Chưa khai báo"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleJobStatus(job)}
                    className="self-end rounded-lg border border-gray-300 px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 sm:self-center"
                  >
                    {job.status === "PUBLISHED" ? "Đóng tin" : "Mở lại tin"}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Modal Đăng tin tuyển dụng mới */}
        {showJobModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleCreateJob}
              className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            >
              <h3 className="text-lg font-bold text-gray-900">
                Đăng tin tuyển dụng mới
              </h3>

              {jobError && (
                <div className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {jobError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Tiêu đề vị trí *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Backend Developer (Python / FastAPI)"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Địa điểm
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Hình thức
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="FULL_TIME">Full-time</option>
                    <option value="PART_TIME">Part-time</option>
                    <option value="INTERNSHIP">Thực tập</option>
                    <option value="REMOTE">Remote</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Cấp bậc
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    <option value="INTERN">Intern</option>
                    <option value="FRESHER">Fresher</option>
                    <option value="JUNIOR">Junior</option>
                    <option value="MIDDLE">Middle</option>
                    <option value="SENIOR">Senior</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Lương tối thiểu (triệu VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Lương tối đa (triệu VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Kỹ năng yêu cầu (ngăn cách bởi dấu phẩy — dùng cho AI Matching)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Python, FastAPI, PostgreSQL, React"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Mô tả công việc *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả nhiệm vụ chính, quyền lợi và môi trường làm việc..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJobModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingJob}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {creatingJob ? "Đang đăng..." : "Đăng tin ngay"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Modal Xem CV Snapshot bất biến (BR-06) */}
        {snapshot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
              <div className="mb-4 flex items-start justify-between border-b border-gray-200 pb-3">
                <div>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                    CV SNAPSHOT BẤT BIẾN (BR-06)
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-gray-900">
                    {snapshot.resume_snapshot.profile?.name || snapshot.candidate_name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {snapshot.resume_snapshot.profile?.email || snapshot.candidate_email} •{" "}
                    {snapshot.resume_snapshot.profile?.phone} •{" "}
                    {snapshot.resume_snapshot.profile?.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSnapshot(null)}
                  className="rounded-md bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Đóng
                </button>
              </div>

              <div className="space-y-4 text-sm text-gray-700">
                {snapshot.resume_snapshot.profile?.summary && (
                  <div>
                    <h4 className="font-bold text-blue-700">MỤC TIÊU NGHỀ NGHIỆP</h4>
                    <p className="mt-1">{snapshot.resume_snapshot.profile.summary}</p>
                  </div>
                )}

                {snapshot.resume_snapshot.workExperiences?.some((w) => w.company || w.jobTitle) && (
                  <div>
                    <h4 className="font-bold text-blue-700">KINH NGHIỆM LÀM VIỆC</h4>
                    {snapshot.resume_snapshot.workExperiences.map((w, i) => (
                      <div key={i} className="mt-2">
                        <p className="font-semibold">
                          {w.jobTitle} — {w.company}{" "}
                          <span className="font-normal text-gray-500">({w.date})</span>
                        </p>
                        <ul className="list-disc pl-5 text-xs">
                          {w.descriptions?.map((d, j) => (
                            <li key={j}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {snapshot.resume_snapshot.projects?.some((p) => p.project) && (
                  <div>
                    <h4 className="font-bold text-blue-700">DỰ ÁN TIÊU BIỂU</h4>
                    {snapshot.resume_snapshot.projects.map((p, i) => (
                      <div key={i} className="mt-2">
                        <p className="font-semibold">
                          {p.project}{" "}
                          <span className="font-normal text-gray-500">({p.date})</span>
                        </p>
                        <ul className="list-disc pl-5 text-xs">
                          {p.descriptions?.map((d, j) => (
                            <li key={j}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {snapshot.resume_snapshot.educations?.some((e) => e.school) && (
                  <div>
                    <h4 className="font-bold text-blue-700">HỌC VẤN</h4>
                    {snapshot.resume_snapshot.educations.map((e, i) => (
                      <p key={i} className="mt-1 text-xs">
                        <b>{e.school}</b> — {e.degree} ({e.date}) {e.gpa ? `• GPA: ${e.gpa}` : ""}
                      </p>
                    ))}
                  </div>
                )}

                {snapshot.resume_snapshot.skills?.descriptions?.length > 0 && (
                  <div>
                    <h4 className="font-bold text-blue-700">KỸ NĂNG</h4>
                    <ul className="mt-1 list-disc pl-5 text-xs">
                      {snapshot.resume_snapshot.skills.descriptions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}