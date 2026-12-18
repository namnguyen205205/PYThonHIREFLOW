import { useState } from "react";
import { Form, FormSection } from "components/ResumeForm/Form";
import {
  Input,
  BulletListTextarea,
} from "components/ResumeForm/Form/InputGroup";
import type { CreateHandleChangeArgsWithDescriptions } from "components/ResumeForm/types";
import { useAppDispatch, useAppSelector } from "lib/redux/hooks";
import {
  changeWorkExperiences,
  selectWorkExperiences,
} from "lib/redux/resumeSlice";
import type { ResumeWorkExperience } from "lib/redux/types";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { apiFetch, getStoredUser } from "lib/api";

export const WorkExperiencesForm = () => {
  const workExperiences = useAppSelector(selectWorkExperiences);
  const dispatch = useAppDispatch();
  const [loadingIdx, setLoadingIdx] = useState<number | null>(null);
  const [aiError, setAiError] = useState("");

  const showDelete = workExperiences.length > 1;

  // Gọi API thật POST /api/v1/ai/resume/improve để viết lại mô tả kinh nghiệm chuẩn ATS
  const handleAiPolishDescription = async (
    idx: number,
    jobTitle: string,
    descriptions: string[]
  ) => {
    const user = getStoredUser();
    if (!user || user.role !== "CANDIDATE") {
      setAiError("Vui lòng đăng nhập tài khoản Ứng viên để sử dụng tính năng AI.");
      return;
    }
    setLoadingIdx(idx);
    setAiError("");
    try {
      const res = await apiFetch<{ improved_text: string; bullets: string[] }>(
        "/ai/resume/improve",
        {
          method: "POST",
          body: JSON.stringify({
            field_type: "experience",
            target_role: jobTitle || "Backend Developer",
            current_text: descriptions.join("\n"),
          }),
        }
      );
      const nextBullets =
        res.bullets && res.bullets.length > 0
          ? res.bullets
          : res.improved_text
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean);
      if (nextBullets.length > 0) {
        dispatch(
          changeWorkExperiences({
            idx,
            field: "descriptions",
            value: nextBullets,
          } as any)
        );
      }
    } catch (err: any) {
      setAiError(err.message || "Không thể gọi AI lúc này.");
    } finally {
      setLoadingIdx(null);
    }
  };

  return (
    <Form form="workExperiences" addButtonText="+ Thêm kinh nghiệm">
      {aiError && (
        <p className="mb-2 rounded bg-rose-50 px-3 py-1.5 text-xs text-rose-600">
          {aiError}
        </p>
      )}
      {workExperiences.map(({ company, jobTitle, date, descriptions }, idx) => {
        const handleWorkExperienceChange = (
          ...[
            field,
            value,
          ]: CreateHandleChangeArgsWithDescriptions<ResumeWorkExperience>
        ) => {
          dispatch(changeWorkExperiences({ idx, field, value } as any));
        };
        const showMoveUp = idx !== 0;
        const showMoveDown = idx !== workExperiences.length - 1;

        return (
          <FormSection
            key={idx}
            form="workExperiences"
            idx={idx}
            showMoveUp={showMoveUp}
            showMoveDown={showMoveDown}
            showDelete={showDelete}
            deleteButtonTooltipText="Xóa mục này"
          >
            <Input
              label="Tên công ty / Doanh nghiệp"
              labelClassName="col-span-full"
              name="company"
              placeholder="FPT Software, Viettel, VNG..."
              value={company}
              onChange={handleWorkExperienceChange}
            />
            <Input
              label="Chức danh / Vị trí đảm nhiệm"
              labelClassName="col-span-4"
              name="jobTitle"
              placeholder="Backend Developer, Fresher Python..."
              value={jobTitle}
              onChange={handleWorkExperienceChange}
            />
            <Input
              label="Thời gian làm việc"
              labelClassName="col-span-2"
              name="date"
              placeholder="06/2023 - Hiện tại"
              value={date}
              onChange={handleWorkExperienceChange}
            />
            <div className="col-span-full">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-700">
                  Mô tả công việc & Thành tựu đạt được
                </label>
                <button
                  type="button"
                  disabled={loadingIdx === idx}
                  onClick={() =>
                    handleAiPolishDescription(idx, jobTitle, descriptions)
                  }
                  className="flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-60"
                >
                  <SparklesIcon className="h-3 w-3 text-blue-600" />
                  {loadingIdx === idx
                    ? "AI đang tối ưu..."
                    : "✨ AI viết lại chuẩn ATS"}
                </button>
              </div>
              <BulletListTextarea
                label=""
                labelClassName="hidden"
                name="descriptions"
                placeholder="Mỗi dòng là một đầu việc hoặc kết quả đạt được (bắt đầu bằng gạch đầu dòng)..."
                value={descriptions}
                onChange={handleWorkExperienceChange}
              />
            </div>
          </FormSection>
        );
      })}
    </Form>
  );
};
