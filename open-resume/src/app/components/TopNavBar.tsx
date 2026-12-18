"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { cx } from "lib/cx";
import { AuthUser, clearAuth, getStoredUser } from "lib/api";
import {
  SparklesIcon,
  BriefcaseIcon,
  DocumentTextIcon,
  ArrowRightOnRectangleIcon,
} from "@heroicons/react/24/outline";

export const TopNavBar = () => {
  const pathName = usePathname();
  const router = useRouter();
  const isHomePage = pathName === "/";
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const syncUser = () => setUser(getStoredUser());
    syncUser();
    window.addEventListener("hireflow-auth-change", syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener("hireflow-auth-change", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  return (
    <header
      aria-label="Site Header"
      className={cx(
        "flex h-[var(--top-nav-bar-height)] items-center border-b-2 border-gray-100 bg-white px-4 lg:px-12",
        isHomePage && "bg-dot"
      )}
    >
      <div className="flex h-10 w-full items-center justify-between">
        {/* Logo HireFlow AI */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <SparklesIcon className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">
            HireFlow <span className="text-blue-600">AI</span>
          </span>
        </Link>

        {/* Menu điều hướng */}
        <nav
          aria-label="Site Nav Bar"
          className="flex items-center gap-1 text-sm font-medium"
        >
          {(!user || user.role === "CANDIDATE") && (
            <Link
              className={cx(
                "flex items-center gap-1.5 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100 hover:text-blue-600",
                pathName === "/resume-builder" &&
                  "bg-blue-50 font-semibold text-blue-600"
              )}
              href="/resume-builder"
            >
              <DocumentTextIcon className="h-4 w-4" />
              Tạo CV với AI
            </Link>
          )}

          <Link
            className={cx(
              "flex items-center gap-1.5 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100 hover:text-blue-600",
              pathName === "/jobs" && "bg-blue-50 font-semibold text-blue-600"
            )}
            href="/jobs"
          >
            <BriefcaseIcon className="h-4 w-4" />
            Tìm việc làm
          </Link>

          {(!user || user.role === "RECRUITER") && (
            <Link
              className={cx(
                "rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100 hover:text-blue-600",
                pathName === "/recruiter" &&
                  "bg-blue-50 font-semibold text-blue-600"
              )}
              href="/recruiter"
            >
              Nhà tuyển dụng
            </Link>
          )}

          {/* Khu vực Tài khoản */}
          <div className="ml-2 flex items-center gap-2 border-l border-gray-200 pl-4">
            {user ? (
              <>
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {user.role === "RECRUITER" ? "Nhà tuyển dụng" : "Ứng viên"}
                  </span>
                  <span className="max-w-[160px] truncate text-xs text-gray-600">
                    {user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                >
                  <ArrowRightOnRectangleIcon className="h-4 w-4" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};