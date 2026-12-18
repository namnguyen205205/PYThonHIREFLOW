"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  UsersIcon,
  DocumentTextIcon,
  BriefcaseIcon,
  ClipboardDocumentCheckIcon,
  ShieldCheckIcon,
  LockClosedIcon,
  LockOpenIcon,
} from "@heroicons/react/24/outline";
import { apiFetch, AuthUser, getStoredUser } from "lib/api";

interface SystemStats {
  total_users: number;
  total_candidates: number;
  total_recruiters: number;
  total_resumes: number;
  total_jobs: number;
  published_jobs: number;
  closed_jobs: number;
  total_applications: number;
  applications_by_status: Record<string, number>;
}

interface AdminUser {
  id: string;
  email: string;
  role: string;
  is_active: boolean;
  display_name: string | null;
  created_at: string;
}

interface AdminJob {
  id: string;
  title: string;
  company_name: string;
  location: string;
  level: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  recruiter_email: string | null;
  created_at: string;
}

const APP_STATUS_VI: Record<string, { label: string; color: string }> = {
  APPLIED: { label: "Mới nộp", color: "bg-blue-500" },
  SCREENING: { label: "Đang sàng lọc", color: "bg-amber-500" },
  INTERVIEWING: { label: "Phỏng vấn", color: "bg-purple-500" },
  OFFERED: { label: "Đã gửi Offer", color: "bg-emerald-500" },
  HIRED: { label: "Trúng tuyển", color: "bg-green-600" },
  REJECTED: { label: "Từ chối", color: "bg-rose-500" },
  WITHDRAWN: { label: "Đã rút đơn", color: "bg-gray-400" },
};

export default function AdminDashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tab, setTab] = useState<"users" | "jobs">("users");
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAdminData = async () => {
    setLoading(true);
    setError("");
    try {
      const [s, uList, jList] = await Promise.all([
        apiFetch<SystemStats>("/admin/statistics"),
        apiFetch<AdminUser[]>("/admin/users"),
        apiFetch<AdminJob[]>("/admin/jobs"),
      ]);
      setStats(s);
      setUsers(uList);
      setJobs(jList);
    } catch (err: any) {
      setError(err.message || "Không thể tải dữ liệu quản trị.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    if (u && u.role === "ADMIN") {
      loadAdminData();
    } else {
      setLoading(false);
    }
  }, []);

  const handleToggleUser = async (userId: string) => {
    try {
      await apiFetch(`/admin/users/${userId}/toggle-active`, {
        method: "PATCH",
      });
      await loadAdminData();
    } catch (err: any) {
      alert(err.message || "Thao tác thất bại.");
    }
  };

  const handleModerateJob = async (
    jobId: string,
    newStatus: "PUBLISHED" | "CLOSED"
  ) => {
    try {
      await apiFetch(`/admin/jobs/${jobId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await loadAdminData();
    } catch (err: any) {
      alert(err.message || "Không thể cập nhật trạng thái tin.");
    }
  };

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <ShieldCheckIcon className="mx-auto mb-3 h-12 w-12 text-purple-600" />
          <h2 className="text-xl font-bold text-gray-900">
            Khu vực Quản trị Hệ thống (Admin)
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Chỉ tài khoản <b>Quản trị viên (ADMIN)</b> mới có quyền truy cập.
            Vui lòng đăng nhập bằng tài khoản quản trị (ví dụ:{" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">
              admin@hireflow.vn
            </code>
            ).
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
            >
              Đăng nhập tài khoản Admin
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
        <div className="mb-8 flex items-center justify-between border-b border-gray-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="h-7 w-7 text-purple-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Bảng Điều Khiển Quản Trị — HireFlow AI
              </h1>
            </div>
            <p className="mt-1 text-sm text-gray-600">
              Thống kê toàn hệ thống, quản lý tài khoản và kiểm duyệt tin tuyển dụng
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* 4 thẻ KPI tổng quan */}
        {stats && (
          <>
            <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <UsersIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Tổng người dùng</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total_users}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {stats.total_candidates} Ứng viên • {stats.total_recruiters} Nhà tuyển dụng
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                    <DocumentTextIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Tổng số CV đã lưu</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total_resumes}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Lưu trữ dạng JSONB chuẩn ATS
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                    <BriefcaseIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Tin tuyển dụng</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total_jobs}</p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {stats.published_jobs} Đang mở • {stats.closed_jobs} Đã đóng/ẩn
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                    <ClipboardDocumentCheckIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Đơn ứng tuyển</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.total_applications}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Có kèm CV Snapshot bất biến
                </p>
              </div>
            </div>

            {/* Thống kê đơn ứng tuyển theo trạng thái */}
            <div className="mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-bold text-gray-800">
                Phân bổ đơn ứng tuyển theo trạng thái
              </h2>
              <div className="flex flex-wrap gap-3">
                {Object.entries(APP_STATUS_VI).map(([key, info]) => {
                  const count = stats.applications_by_status[key] || 0;
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs"
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${info.color}`} />
                      <span className="font-medium text-gray-700">{info.label}:</span>
                      <span className="font-bold text-gray-900">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Tabs Quản lý */}
        <div className="mb-5 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "users"
                ? "bg-purple-600 text-white"
                : "bg-white text-gray-700 ring-1 ring-gray-200"
            }`}
          >
            Quản lý Tài khoản ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("jobs")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "jobs"
                ? "bg-purple-600 text-white"
                : "bg-white text-gray-700 ring-1 ring-gray-200"
            }`}
          >
            Kiểm duyệt Tin tuyển dụng ({jobs.length})
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-gray-500">Đang tải dữ liệu...</p>
        ) : tab === "users" ? (
          /* Bảng quản lý người dùng */
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 font-semibold text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Tên / Công ty</th>
                    <th className="px-6 py-3.5">Email</th>
                    <th className="px-6 py-3.5">Vai trò</th>
                    <th className="px-6 py-3.5">Trạng thái</th>
                    <th className="px-6 py-3.5">Ngày tạo</th>
                    <th className="px-6 py-3.5 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        {u.display_name || "Quản trị viên"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{u.email}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.role === "ADMIN"
                              ? "bg-purple-100 text-purple-800"
                              : u.role === "RECRUITER"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {u.is_active ? (
                          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                            Hoạt động
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                            Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500">
                        {new Date(u.created_at).toLocaleDateString("vi-VN")}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {u.id !== user.id ? (
                          <button
                            type="button"
                            onClick={() => handleToggleUser(u.id)}
                            className={`inline-flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold ${
                              u.is_active
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {u.is_active ? (
                              <>
                                <LockClosedIcon className="h-3.5 w-3.5" /> Khóa
                              </>
                            ) : (
                              <>
                                <LockOpenIcon className="h-3.5 w-3.5" /> Mở khóa
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">Bạn</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Bảng kiểm duyệt tin tuyển dụng */
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 font-semibold text-gray-500">
                  <tr>
                    <th className="px-6 py-3.5">Tiêu đề tin</th>
                    <th className="px-6 py-3.5">Công ty / Người đăng</th>
                    <th className="px-6 py-3.5">Địa điểm & Cấp bậc</th>
                    <th className="px-6 py-3.5">Trạng thái</th>
                    <th className="px-6 py-3.5 text-right">Kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-bold text-gray-900">{j.title}</td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-800">{j.company_name}</div>
                        <div className="text-xs text-gray-500">{j.recruiter_email}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-600">
                        {j.location} • {j.level}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            j.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {j.status === "PUBLISHED" ? "Đang hiển thị" : "Đã ẩn/đóng"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {j.status === "PUBLISHED" ? (
                          <button
                            type="button"
                            onClick={() => handleModerateJob(j.id, "CLOSED")}
                            className="rounded bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Ẩn / Đóng tin
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleModerateJob(j.id, "PUBLISHED")}
                            className="rounded bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Duyệt mở lại
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}