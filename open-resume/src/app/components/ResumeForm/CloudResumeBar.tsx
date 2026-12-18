"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CloudArrowUpIcon,
  SparklesIcon,
  ChartBarIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { apiFetch, getStoredUser } from "lib/api";
import { useAppDispatch, useAppSelector } from "lib/redux/hooks";
import {
  initialEducation,
  initialFeaturedSkill,
  initialProject,
  initialWorkExperience,
  selectResume,
  setResume,
} from "lib/redux/resumeSlice";
import { selectSettings } from "lib/redux/settingsSlice";
import type { Resume } from "lib/redux/types";

interface SavedResume {
  id: string;
  title: string;
  content: Resume;
  version: number;
  is_default: boolean;
}

interface AnalyzeResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  disclaimer: string;
  mode: string;
}

function normalizeResumeForEditor(raw: Resume): Resume {
  const featured = [...(raw.skills?.featuredSkills || [])];
  while (featured.length < 6) {
    featured.push({ ...initialFeaturedSkill });
  }
  return {
    profile: raw.profile,
    workExperiences:
      raw.workExperiences?.length > 0
        ? raw.workExperiences
        : [{ ...initialWorkExperience }],
    educations:
      raw.educations?.length > 0 ? raw.educations : [{ ...initialEducation }],
    projects:
      raw.projects?.length > 0 ? raw.projects : [{ ...initialProject }],
    skills: {
      featuredSkills: featured.slice(0, 6),
      descriptions: raw.skills?.descriptions || [],
    },
    custom: raw.custom || { descriptions: [] },
  };
}

export const CloudResumeBar = () => {
  const dispatch = useAppDispatch();
  const resume = useAppSelector(selectResume);
  const settings = useAppSelector(selectSettings);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [savedResumes, setSavedResumes] = useState<SavedResume[]>([]);
  const [currentResumeId, setCurrentResumeId] = useState<string>("");
  const [title, setTitle] = useState("CV của tôi - HireFlow AI");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // State cho Modal AI tạo CV
  const [showAiModal, setShowAiModal] = useState(false);
  const [targetRole, setTargetRole] = useState("Backend Developer (Python FastAPI)");
  const [rawInfo, setRawInfo] = useState("");
  const [jdText, setJdText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // State cho kết quả phân tích CV
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeResult | null>(null);

  const loadMyResumes = async () => {
    try {
      const list = await apiFetch<SavedResume[]>("/resumes");
      setSavedResumes(list);
    } catch {
      // Bỏ qua nếu chưa phải Candidate hoặc token hết hạn
    }
  };

  useEffect(() => {
    const user = getStoredUser();
    if (user && user.role === "CANDIDATE") {
      setIsLoggedIn(true);
      loadMyResumes();
    } else {
      setIsLoggedIn(false);
    }
  }, []);

  const handleSelectSavedResume = (id: string) => {
    setCurrentResumeId(id);
    setStatusMsg("");
    setErrorMsg("");
    if (!id) {
      setTitle("CV mới - HireFlow AI");
      return;
    }
    const found = savedResumes.find((r) => r.id === id);
    if (found) {
      setTitle(found.title);
      dispatch(setResume(normalizeResumeForEditor(found.content)));
      setStatusMsg(`Đã tải CV "${found.title}" (v${found.version})`);
    }
  };

  const handleSaveToServer = async () => {
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      if (currentResumeId) {
        const updated = await apiFetch<SavedResume>(
          `/resumes/${currentResumeId}`,
          {
            method: "PUT",
            body: JSON.stringify({
              title,
              content: resume,
              settings,
            }),
          }
        );
        setStatusMsg(`Đã cập nhật "${updated.title}" (phiên bản v${updated.version})`);
      } else {
        const created = await apiFetch<SavedResume>("/resumes", {
          method: "POST",
          body: JSON.stringify({
            title,
            content: resume,
            settings,
            is_default: savedResumes.length === 0,
          }),
        });
        setCurrentResumeId(created.id);
        setStatusMsg(`Đã lưu CV mới "${created.title}" vào hệ thống!`);
      }
      await loadMyResumes();
    } catch (err: any) {
      setErrorMsg(err.message || "Không thể lưu CV.");
    } finally {
      setSaving(false);
    }
  };

  const handleAiGenerateDraft = async () => {
    setAiLoading(true);
    setErrorMsg("");
    try {
      const res = await apiFetch<{
        draft_content: Resume;
        note: string;
        mode: string;
      }>("/ai/resume/generate", {
        method: "POST",
        body: JSON.stringify({
          target_role: targetRole,
          raw_profile_info: rawInfo,
          job_description: jdText || null,
        }),
      });
      dispatch(setResume(normalizeResumeForEditor(res.draft_content)));
      setShowAiModal(false);
      setStatusMsg(
        `✨ Đã sinh bản nháp CV (${res.mode}). Hãy rà soát lại và bấm "Lưu CV" để lưu chính thức.`
      );
    } catch (err: any) {
      setErrorMsg(err.message || "AI không thể tạo CV lúc này.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleAnalyzeCv = async () => {
    setAnalyzing(true);
    setErrorMsg("");
    try {
      const res = await apiFetch<AnalyzeResult>("/ai/resume/analyze", {
        method: "POST",
        body: JSON.stringify({ resume_content: resume }),
      });
      setAnalysis(res);
    } catch (err: any) {
      setErrorMsg(err.message || "Không thể phân tích CV.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        Bạn đang soạn CV ở chế độ khách.{" "}
        <Link href="/login" className="font-bold text-blue-700 underline">
          Đăng nhập tài khoản Ứng viên
        </Link>{" "}
        để lưu CV lên hệ thống, dùng AI tạo/phân tích CV và nộp hồ sơ trực tiếp!
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-blue-200 bg-white p-4 shadow-sm">
      {/* Chọn CV đã lưu & Đặt tên */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select
          value={currentResumeId}
          onChange={(e) => handleSelectSavedResume(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">+ Tạo bản CV mới</option>
          {savedResumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title} (v{r.version}){r.is_default ? " ★" : ""}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Đặt tên cho bản CV này..."
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Hàng nút thao tác chính */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSaveToServer}
          disabled={saving}
          className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
        >
          <CloudArrowUpIcon className="h-4 w-4" />
          {saving
            ? "Đang lưu..."
            : currentResumeId
            ? "Cập nhật CV"
            : "Lưu CV lên hệ thống"}
        </button>

        <button
          type="button"
          onClick={() => setShowAiModal(true)}
          className="flex items-center gap-1.5 rounded-md bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100"
        >
          <SparklesIcon className="h-4 w-4" />
          AI Tạo bản nháp CV
        </button>

        <button
          type="button"
          onClick={handleAnalyzeCv}
          disabled={analyzing}
          className="flex items-center gap-1.5 rounded-md bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100 disabled:opacity-60"
        >
          <ChartBarIcon className="h-4 w-4" />
          {analyzing ? "Đang phân tích..." : "AI Phân tích CV"}
        </button>

        {currentResumeId && (
          <button
            type="button"
            onClick={() => handleSelectSavedResume("")}
            className="ml-auto flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Tạo bản mới
          </button>
        )}
      </div>

      {statusMsg && (
        <p className="rounded bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="rounded bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {errorMsg}
        </p>
      )}

      {/* Bảng kết quả AI Phân tích CV */}
      {analysis && (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900">
              Kết quả đánh giá CV ({analysis.mode})
            </span>
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-bold text-white">
              {analysis.score}/100 điểm
            </span>
          </div>
          {analysis.strengths.length > 0 && (
            <div>
              <p className="font-semibold text-emerald-800">Điểm mạnh:</p>
              <ul className="list-disc pl-4 text-gray-700">
                {analysis.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {analysis.weaknesses.length > 0 && (
            <div>
              <p className="font-semibold text-amber-800">Cần bổ sung:</p>
              <ul className="list-disc pl-4 text-gray-700">
                {analysis.weaknesses.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          {analysis.suggestions.length > 0 && (
            <div>
              <p className="font-semibold text-blue-800">Gợi ý cải thiện:</p>
              <ul className="list-disc pl-4 text-gray-700">
                {analysis.suggestions.map((sg, i) => (
                  <li key={i}>{sg}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center justify-between pt-1 text-[11px] text-gray-500">
            <span>{analysis.disclaimer}</span>
            <button
              type="button"
              onClick={() => setAnalysis(null)}
              className="font-semibold text-gray-600 hover:underline"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Modal AI Tạo bản nháp CV */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">
              ✨ AI Tạo bản nháp CV chuẩn ATS
            </h3>
            <p className="text-xs text-gray-500">
              AI chỉ sắp xếp và chuẩn hóa từ thông tin thật bạn nhập (không tự bịa bằng cấp hay kinh nghiệm).
            </p>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Vị trí ứng tuyển mục tiêu
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Thông tin của bạn (họ tên, trường, dự án, kỹ năng, kinh nghiệm...)
              </label>
              <textarea
                rows={5}
                value={rawInfo}
                onChange={(e) => setRawInfo(e.target.value)}
                placeholder="Ví dụ: Tôi là Nguyễn Văn An, sinh viên năm 4 CNTT Đại học Bách Khoa, GPA 3.5. Biết Python, FastAPI, PostgreSQL, React. Từng làm đồ án HireFlow AI..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Nội dung JD mục tiêu (tùy chọn)
              </label>
              <textarea
                rows={2}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Dán JD công việc bạn muốn ứng tuyển để AI nhấn mạnh từ khóa phù hợp..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="rounded-md border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={aiLoading || rawInfo.trim().length < 20}
                onClick={handleAiGenerateDraft}
                className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {aiLoading ? "AI đang sinh bản nháp..." : "Sinh bản nháp CV"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};