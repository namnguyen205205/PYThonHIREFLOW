"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  SparklesIcon,
  BookmarkIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import { BookmarkIcon as BookmarkSolidIcon } from "@heroicons/react/24/solid";
import { apiFetch, AuthUser, getStoredUser } from "lib/api";
import type { Resume } from "lib/redux/types";

interface Job {
  id: string;
  title: string;
  company_name: string;
  location: string;
  employment_type: string;
  level: string;
  salary_min: number | null;
  salary_max: number | null;
  description: string;
  requirements: string | null;
  skills: string[];
  status: string;
  expires_at: string | null;
  created_at: string;
}

interface SavedResume {
  id: string;
  title: string;
  version: number;
  is_default: boolean;
  content: Resume;
}

interface MyApplication {
  id: string;
  job_id: string;
  job_title: string | null;
  company_name: string | null;
  resume_title: string;
  status: string;
  ai_match_score: number | null;
  applied_at: string;
}

interface MatchPreview {
  score: number;
  matched_skills: string[];
  missing_skills: string[];
  suggestions: string[];
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  APPLIED: { label: "Đã nộp", color: "bg-blue-100 text-blue-800" },
  SCREENING: { label: "Đang sàng lọc", color: "bg-amber-100 text-amber-800" },
  INTERVIEWING: { label: "Phỏng vấn", color: "bg-purple-100 text-purple-800" },
  OFFERED: { label: "Đã nhận Offer", color: "bg-emerald-100 text-emerald-800" },
  HIRED: { label: "Trúng tuyển", color: "bg-green-100 text-green-800" },
  REJECTED: { label: "Chưa phù hợp", color: "bg-rose-100 text-rose-800" },
  WITHDRAWN: { label: "Đã rút đơn", color: "bg-gray-100 text-gray-600" },
};

function formatSalary(min: number | null, max: number | null) {
  if (min && max) return `${min} - ${max} Triệu`;
  if (min) return `Từ ${min} Triệu`;
  if (max) return `Đến ${max} Triệu`;
  return "Thỏa thuận";
}

export default function JobsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<"jobs" | "saved" | "applications">(
    "jobs"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [myResumes, setMyResumes] = useState<SavedResume[]>([]);
  const [myApps, setMyApps] = useState<MyApplication[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);

  // Modal xem chi tiết JD
  const [detailJob, setDetailJob] = useState<Job | null>(null);

  // Modal ứng tuyển
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  // So khớp AI trước khi nộp
  const [checkingMatch, setCheckingMatch] = useState(false);
  const [matchPreview, setMatchPreview] = useState<MatchPreview | null>(null);

  const fetchJobs = async (keyword = "") => {
    setLoadingJobs(true);
    try {
      const qs = keyword.trim()
        ? `?keyword=${encodeURIComponent(keyword.trim())}`
        : "";
      const res = await apiFetch<{ items: Job[]; total: number }>(`/jobs${qs}`);
      setJobs(res.items);
    } catch {
      setJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  };

  const fetchCandidateData = async () => {
    try {
      const [resumes, apps, saved] = await Promise.all([
        apiFetch<SavedResume[]>("/resumes"),
        apiFetch<MyApplication[]>("/candidates/me/applications"),
        apiFetch<Job[]>("/jobs/saved/me"),
      ]);
      setMyResumes(resumes);
      setMyApps(apps);
      setSavedJobs(saved);
      if (resumes.length > 0) {
        const def = resumes.find((r) => r.is_default) || resumes[0];
        setSelectedResumeId((prev) => prev || def.id);
      }
    } catch {
      // Bỏ qua nếu chưa đăng nhập
    }
  };

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    fetchJobs();
    if (u && u.role === "CANDIDATE") {
      fetchCandidateData();
    }
  }, []);

  const savedJobIds = new Set(savedJobs.map((j) => j.id));
  const appliedJobIds = new Set(
    myApps.filter((a) => a.status !== "WITHDRAWN").map((a) => a.job_id)
  );

  const handleToggleSaveJob = async (job: Job) => {
    if (!user || user.role !== "CANDIDATE") {
      alert("Vui lòng đăng nhập bằng tài khoản Ứng viên để lưu việc làm.");
      return;
    }
    const isSaved = savedJobIds.has(job.id);
    try {
      await apiFetch(`/jobs/${job.id}/save`, {
        method: isSaved ? "DELETE" : "POST",
      });
      await fetchCandidateData();
    } catch (err: any) {
      alert(err.message || "Không thể cập nhật trạng thái lưu việc.");
    }
  };

  const openApplyModal = (job: Job) => {
    setDetailJob(null);
    setSelectedJob(job);
    setApplyError("");
    setAppliedSuccess(false);
    setCoverLetter("");
    setMatchPreview(null);
  };

  const handleCheckAiMatch = async () => {
    if (!selectedJob || !selectedResumeId) return;
    const resumeObj = myResumes.find((r) => r.id === selectedResumeId);
    if (!resumeObj) return;
    setCheckingMatch(true);
    setApplyError("");
    try {
      const res = await apiFetch<MatchPreview>("/ai/resume/analyze", {
        method: "POST",
        body: JSON.stringify({
          resume_content: resumeObj.content,
          job_id: selectedJob.id,
        }),
      });
      setMatchPreview(res);
    } catch (err: any) {
      setApplyError(err.message || "Không thể chấm điểm AI lúc này.");
    } finally {
      setCheckingMatch(false);
    }
  };

  const confirmApply = async () => {
    if (!selectedJob || !selectedResumeId) return;
    setSubmitting(true);
    setApplyError("");
    try {
      await apiFetch(`/jobs/${selectedJob.id}/applications`, {
        method: "POST",
        body: JSON.stringify({
          resume_id: selectedResumeId,
          cover_letter: coverLetter || null,
        }),
      });
      setAppliedSuccess(true);
      await fetchCandidateData();
      setTimeout(() => {
        setSelectedJob(null);
        setAppliedSuccess(false);
      }, 1600);
    } catch (err: any) {
      setApplyError(err.message || "Nộp hồ sơ thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (appId: string) => {
    try {
      await apiFetch(`/candidates/me/applications/${appId}/withdraw`, {
        method: "POST",
      });
      await fetchCandidateData();
    } catch (err: any) {
      alert(err.message || "Không thể rút đơn.");
    }
  };

  const renderJobCard = (job: Job) => {
    const alreadyApplied = appliedJobIds.has(job.id);
    const isSaved = savedJobIds.has(job.id);
    return (
      <div
        key={job.id}
        className="flex flex-col items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md sm:flex-row sm:items-center"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDetailJob(job)}
              className="text-left text-lg font-bold text-gray-900 hover:text-blue-600"
            >
              {job.title}
            </button>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              {job.employment_type}
            </span>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
              {job.level}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-700">{job.company_name}</p>
          <p className="line-clamp-2 text-xs text-gray-500">{job.description}</p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <MapPinIcon className="h-3.5 w-3.5" />
              {job.location}
            </span>
            <span className="flex items-center gap-1 font-semibold text-emerald-600">
              <CurrencyDollarIcon className="h-3.5 w-3.5" />
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
            <span className="flex items-center gap-1">
              <BriefcaseIcon className="h-3.5 w-3.5" />
              {new Date(job.created_at).toLocaleDateString("vi-VN")}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {job.skills.map((tag) => (
              <span
                key={tag}
                className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-600"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:flex-col sm:items-end sm:self-center">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDetailJob(job)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <EyeIcon className="h-4 w-4" />
              Chi tiết
            </button>

            {user?.role === "CANDIDATE" && (
              <button
                type="button"
                onClick={() => handleToggleSaveJob(job)}
                title={isSaved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  isSaved
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkSolidIcon className="h-4 w-4 text-amber-500" />
                    Đã lưu
                  </>
                ) : (
                  <>
                    <BookmarkIcon className="h-4 w-4" />
                    Lưu
                  </>
                )}
              </button>
            )}
          </div>

          {alreadyApplied ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircleIcon className="h-4 w-4" />
              Đã ứng tuyển
            </span>
          ) : (
            <button
              type="button"
              onClick={() => openApplyModal(job)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Ứng tuyển ngay
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Banner tiêu đề */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Cơ Hội Việc Làm Dành Cho Bạn
          </h1>
          <p className="mt-2 text-base text-gray-600">
            Khám phá tin tuyển dụng thật và so khớp CV tự động cùng{" "}
            <span className="font-semibold text-blue-600">HireFlow AI</span>
          </p>
        </div>

        {/* 3 Tab cho Candidate: Việc làm / Việc đã lưu / Đơn của tôi */}
        {user?.role === "CANDIDATE" && (
          <div className="mx-auto mb-6 flex max-w-xl justify-center gap-1.5 rounded-lg bg-gray-200/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("jobs")}
              className={`flex-1 rounded-md py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "jobs"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Việc làm ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("saved")}
              className={`flex-1 rounded-md py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "saved"
                  ? "bg-white text-amber-600 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Việc đã lưu ({savedJobs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("applications")}
              className={`flex-1 rounded-md py-2 text-xs font-semibold sm:text-sm ${
                activeTab === "applications"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600"
              }`}
            >
              Đơn của tôi ({myApps.length})
            </button>
          </div>
        )}

        {activeTab === "jobs" ? (
          <>
            {/* Thanh tìm kiếm */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchJobs(searchTerm);
              }}
              className="mx-auto mb-8 flex max-w-3xl flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-grow">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm theo vị trí, công ty, kỹ năng (Python, React, FastAPI...)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full rounded-lg border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-blue-700"
              >
                Tìm kiếm
              </button>
            </form>

            {loadingJobs ? (
              <p className="py-12 text-center text-sm text-gray-500">
                Đang tải danh sách việc làm...
              </p>
            ) : jobs.length === 0 ? (
              <div className="mx-auto max-w-2xl rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                <p className="text-base font-semibold text-gray-700">
                  Chưa có tin tuyển dụng nào phù hợp.
                </p>
              </div>
            ) : (
              <div className="mx-auto grid max-w-4xl gap-4">
                {jobs.map(renderJobCard)}
              </div>
            )}
          </>
        ) : activeTab === "saved" ? (
          /* Tab Việc đã lưu (FR-16) */
          <div className="mx-auto grid max-w-4xl gap-4">
            {savedJobs.length === 0 ? (
              <p className="rounded-xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Bạn chưa lưu công việc nào. Hãy bấm nút <b>Lưu</b> ở các tin quan tâm để xem lại sau!
              </p>
            ) : (
              savedJobs.map(renderJobCard)
            )}
          </div>
        ) : (
          /* Tab Đơn đã ứng tuyển */
          <div className="mx-auto max-w-4xl space-y-3">
            {myApps.length === 0 ? (
              <p className="rounded-xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                Bạn chưa nộp đơn ứng tuyển nào.
              </p>
            ) : (
              myApps.map((app) => {
                const badge = STATUS_LABELS[app.status] || {
                  label: app.status,
                  color: "bg-gray-100 text-gray-700",
                };
                const canWithdraw = [
                  "APPLIED",
                  "SCREENING",
                  "INTERVIEWING",
                ].includes(app.status);
                return (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        {app.job_title}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {app.company_name} • CV đã nộp: <b>{app.resume_title}</b>
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Ngày nộp:{" "}
                        {new Date(app.applied_at).toLocaleString("vi-VN")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {app.ai_match_score !== null && (
                        <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                          ✨ {app.ai_match_score}% Match
                        </span>
                      )}
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                      {canWithdraw && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(app.id)}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Rút đơn
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Modal Xem chi tiết công việc */}
        {detailJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    {detailJob.title}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-blue-600">
                    {detailJob.company_name}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-600">
                    <span>📍 {detailJob.location}</span>
                    <span>
                      💰 {formatSalary(detailJob.salary_min, detailJob.salary_max)}
                    </span>
                    <span>💼 {detailJob.employment_type}</span>
                    <span>🎯 {detailJob.level}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailJob(null)}
                  className="rounded-md bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Đóng
                </button>
              </div>

              <div className="mt-4 space-y-4 text-sm text-gray-700">
                <div>
                  <h4 className="font-bold text-gray-900">Mô tả công việc</h4>
                  <p className="mt-1 whitespace-pre-line leading-relaxed">
                    {detailJob.description}
                  </p>
                </div>

                {detailJob.requirements && (
                  <div>
                    <h4 className="font-bold text-gray-900">Yêu cầu ứng viên</h4>
                    <p className="mt-1 whitespace-pre-line leading-relaxed">
                      {detailJob.requirements}
                    </p>
                  </div>
                )}

                {detailJob.skills.length > 0 && (
                  <div>
                    <h4 className="font-bold text-gray-900">Kỹ năng chuyên môn</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {detailJob.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-xs font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-2 border-t border-gray-100 pt-4">
                {user?.role === "CANDIDATE" && (
                  <button
                    type="button"
                    onClick={() => handleToggleSaveJob(detailJob)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {savedJobIds.has(detailJob.id) ? "Đã lưu việc" : "Lưu việc làm"}
                  </button>
                )}
                {appliedJobIds.has(detailJob.id) ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
                    <CheckCircleIcon className="h-4 w-4" /> Đã ứng tuyển
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openApplyModal(detailJob)}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Ứng tuyển ngay
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal Ứng tuyển */}
        {selectedJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
              <h3 className="mb-1 text-xl font-bold text-gray-900">
                Ứng tuyển: {selectedJob.title}
              </h3>
              <p className="mb-4 text-sm text-gray-600">
                Công ty:{" "}
                <span className="font-semibold">{selectedJob.company_name}</span>
              </p>

              {!user || user.role !== "CANDIDATE" ? (
                <div className="space-y-4">
                  <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                    Vui lòng đăng nhập bằng tài khoản <b>Ứng viên (Candidate)</b>{" "}
                    để nộp hồ sơ.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedJob(null)}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
                    >
                      Đóng
                    </button>
                    <Link
                      href="/login"
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Đến trang Đăng nhập
                    </Link>
                  </div>
                </div>
              ) : myResumes.length === 0 ? (
                <div className="space-y-4">
                  <p className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                    Bạn chưa có CV nào được lưu trên hệ thống. Hãy vào mục{" "}
                    <b>Tạo CV với AI</b> và bấm <b>Lưu CV lên hệ thống</b> trước
                    khi ứng tuyển nhé!
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedJob(null)}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
                    >
                      Đóng
                    </button>
                    <Link
                      href="/resume-builder"
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Tạo & Lưu CV ngay
                    </Link>
                  </div>
                </div>
              ) : appliedSuccess ? (
                <div className="rounded-lg bg-emerald-50 p-5 text-center">
                  <CheckCircleIcon className="mx-auto mb-2 h-10 w-10 text-emerald-500" />
                  <p className="text-base font-bold text-emerald-800">
                    Nộp hồ sơ thành công!
                  </p>
                  <p className="mt-1 text-xs text-emerald-600">
                    Bản Snapshot CV của bạn đã được đóng băng và gửi đến Nhà tuyển
                    dụng.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {applyError && (
                    <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {applyError}
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Chọn CV muốn nộp
                    </label>
                    <select
                      value={selectedResumeId}
                      onChange={(e) => {
                        setSelectedResumeId(e.target.value);
                        setMatchPreview(null);
                      }}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      {myResumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} (v{r.version})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Nút kiểm tra độ khớp AI trước khi nộp */}
                  <div>
                    <button
                      type="button"
                      disabled={checkingMatch}
                      onClick={handleCheckAiMatch}
                      className="flex items-center gap-1.5 rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <SparklesIcon className="h-4 w-4" />
                      {checkingMatch
                        ? "AI đang so khớp CV với JD..."
                        : "✨ Kiểm tra độ khớp AI trước khi nộp"}
                    </button>

                    {matchPreview && (
                      <div className="mt-2 space-y-1 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 text-xs">
                        <p className="font-bold text-indigo-900">
                          Độ khớp tham khảo: {matchPreview.score}%
                        </p>
                        {matchPreview.matched_skills.length > 0 && (
                          <p className="text-emerald-700">
                            ✓ Kỹ năng khớp:{" "}
                            {matchPreview.matched_skills.join(", ")}
                          </p>
                        )}
                        {matchPreview.missing_skills.length > 0 && (
                          <p className="text-amber-700">
                            ! Còn thiếu so với JD:{" "}
                            {matchPreview.missing_skills.join(", ")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Thư giới thiệu (tùy chọn)
                    </label>
                    <textarea
                      rows={3}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Giới thiệu ngắn gọn lý do bạn phù hợp với vị trí này..."
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedJob(null)}
                      className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={confirmApply}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:opacity-60"
                    >
                      {submitting ? "Đang nộp..." : "Xác nhận nộp đơn"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
