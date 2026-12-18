import { BaseForm } from "components/ResumeForm/Form";
import { Input, Textarea } from "components/ResumeForm/Form/InputGroup";
import { useAppDispatch, useAppSelector } from "lib/redux/hooks";
import { changeProfile, selectProfile } from "lib/redux/resumeSlice";
import { ResumeProfile } from "lib/redux/types";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { apiFetch, getStoredUser } from "lib/api";

export const ProfileForm = () => {
  const profile = useAppSelector(selectProfile);
  const dispatch = useAppDispatch();
  const { name, email, phone, url, summary, location } = profile;
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const handleProfileChange = (field: keyof ResumeProfile, value: string) => {
    dispatch(changeProfile({ field, value }));
  };

  // Gọi API thật POST /api/v1/ai/resume/improve để tối ưu mục tiêu nghề nghiệp
  const handleAiOptimizeSummary = async () => {
    const user = getStoredUser();
    if (!user || user.role !== "CANDIDATE") {
      setAiError("Vui lòng đăng nhập tài khoản Ứng viên để sử dụng tính năng AI.");
      return;
    }
    setIsAiLoading(true);
    setAiError("");
    try {
      const res = await apiFetch<{ improved_text: string }>("/ai/resume/improve", {
        method: "POST",
        body: JSON.stringify({
          field_type: "summary",
          target_role: "Kỹ sư Phần mềm",
          current_text: summary,
        }),
      });
      if (res.improved_text) {
        dispatch(changeProfile({ field: "summary", value: res.improved_text }));
      }
    } catch (err: any) {
      setAiError(err.message || "Không thể gọi AI lúc này.");
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <BaseForm>
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <h3 className="text-lg font-bold text-gray-800">THÔNG TIN CÁ NHÂN</h3>
      </div>

      <div className="grid grid-cols-6 gap-3">
        <Input
          label="Họ và tên"
          labelClassName="col-span-full"
          name="name"
          placeholder="Nguyễn Văn A"
          value={name}
          onChange={handleProfileChange}
        />

        <div className="col-span-full">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-gray-700">
              Mục tiêu nghề nghiệp / Giới thiệu
            </label>
            <button
              type="button"
              onClick={handleAiOptimizeSummary}
              disabled={isAiLoading}
              className="flex items-center gap-1 rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-60"
            >
              <SparklesIcon className="h-3.5 w-3.5 text-blue-600" />
              {isAiLoading ? "AI đang tối ưu..." : "✨ AI tối ưu giới thiệu"}
            </button>
          </div>
          {aiError && (
            <p className="mb-1 text-xs text-rose-600">{aiError}</p>
          )}
          <Textarea
            label=""
            labelClassName="hidden"
            name="summary"
            placeholder="Mô tả ngắn gọn về kinh nghiệm, thế mạnh và định hướng nghề nghiệp..."
            value={summary}
            onChange={handleProfileChange}
          />
        </div>

        <Input
          label="Email liên hệ"
          labelClassName="col-span-4"
          name="email"
          placeholder="nguyenvana@gmail.com"
          value={email}
          onChange={handleProfileChange}
        />
        <Input
          label="Số điện thoại"
          labelClassName="col-span-2"
          name="phone"
          placeholder="0912 345 678"
          value={phone}
          onChange={handleProfileChange}
        />
        <Input
          label="Liên kết (LinkedIn / GitHub / Portfolio)"
          labelClassName="col-span-4"
          name="url"
          placeholder="linkedin.com/in/nguyenvana"
          value={url}
          onChange={handleProfileChange}
        />
        <Input
          label="Địa chỉ / Tỉnh thành"
          labelClassName="col-span-2"
          name="location"
          placeholder="Hà Nội, Việt Nam"
          value={location}
          onChange={handleProfileChange}
        />
      </div>
    </BaseForm>
  );
};
