import { useState } from "react";
import { Form } from "components/ResumeForm/Form";
import {
  BulletListTextarea,
  InputGroupWrapper,
} from "components/ResumeForm/Form/InputGroup";
import { FeaturedSkillInput } from "components/ResumeForm/Form/FeaturedSkillInput";
import { BulletListIconButton } from "components/ResumeForm/Form/IconButton";
import { useAppDispatch, useAppSelector } from "lib/redux/hooks";
import { selectSkills, changeSkills } from "lib/redux/resumeSlice";
import {
  selectShowBulletPoints,
  changeShowBulletPoints,
  selectThemeColor,
} from "lib/redux/settingsSlice";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { apiFetch, getStoredUser } from "lib/api";

export const SkillsForm = () => {
  const skills = useAppSelector(selectSkills);
  const dispatch = useAppDispatch();
  const { featuredSkills, descriptions } = skills;
  const form = "skills";
  const showBulletPoints = useAppSelector(selectShowBulletPoints(form));
  const themeColor = useAppSelector(selectThemeColor) || "#2563eb";
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const handleSkillsChange = (field: "descriptions", value: string[]) => {
    dispatch(changeSkills({ field, value }));
  };
  const handleFeaturedSkillsChange = (
    idx: number,
    skill: string,
    rating: number
  ) => {
    dispatch(changeSkills({ field: "featuredSkills", idx, skill, rating }));
  };
  const handleShowBulletPoints = (value: boolean) => {
    dispatch(changeShowBulletPoints({ field: form, value }));
  };

  // Gọi API thật POST /api/v1/ai/resume/improve để gợi ý / chuẩn hóa bộ kỹ năng
  const handleAiSuggestSkills = async () => {
    const user = getStoredUser();
    if (!user || user.role !== "CANDIDATE") {
      setAiError("Vui lòng đăng nhập tài khoản Ứng viên để sử dụng tính năng AI.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    try {
      const res = await apiFetch<{ improved_text: string; bullets: string[] }>(
        "/ai/resume/improve",
        {
          method: "POST",
          body: JSON.stringify({
            field_type: "skills",
            target_role: "Backend / Fullstack Developer",
            current_text: descriptions.join("\n"),
          }),
        }
      );
      const nextSkills =
        res.bullets && res.bullets.length > 0
          ? res.bullets
          : res.improved_text
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean);
      if (nextSkills.length > 0) {
        dispatch(changeSkills({ field: "descriptions", value: nextSkills }));
      }
    } catch (err: any) {
      setAiError(err.message || "Không thể gọi AI lúc này.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Form form={form}>
      <div className="col-span-full grid grid-cols-6 gap-3">
        <div className="relative col-span-full">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-sm font-semibold text-gray-700">
              Danh sách kỹ năng chuyên môn
            </label>
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAiSuggestSkills}
              className="flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-60"
            >
              <SparklesIcon className="h-3 w-3 text-blue-600" />
              {aiLoading ? "AI đang gợi ý..." : "✨ AI gợi ý bộ kỹ năng IT"}
            </button>
          </div>
          {aiError && <p className="mb-1 text-xs text-rose-600">{aiError}</p>}

          <BulletListTextarea
            label=""
            labelClassName="hidden"
            name="descriptions"
            placeholder="Liệt kê kỹ năng: Ngôn ngữ lập trình, Framework, Database, Kỹ năng mềm..."
            value={descriptions}
            onChange={handleSkillsChange}
            showBulletPoints={showBulletPoints}
          />
          <div className="absolute left-[13rem] top-[0.07rem]">
            <BulletListIconButton
              showBulletPoints={showBulletPoints}
              onClick={handleShowBulletPoints}
            />
          </div>
        </div>

        <div className="col-span-full mb-3 mt-4 border-t-2 border-dotted border-gray-200" />

        <InputGroupWrapper
          label="Kỹ năng thế mạnh nổi bật (Tùy chọn)"
          className="col-span-full"
        >
          <p className="mt-1 text-xs font-normal text-gray-500">
            Chọn các kỹ năng hàng đầu của bạn để hiển thị thanh đánh giá độ thành thạo trên CV.
          </p>
        </InputGroupWrapper>

        {featuredSkills.map(({ skill, rating }, idx) => (
          <FeaturedSkillInput
            key={idx}
            className="col-span-3"
            skill={skill}
            rating={rating}
            setSkillRating={(newSkill, newRating) => {
              handleFeaturedSkillsChange(idx, newSkill, newRating);
            }}
            placeholder={`Kỹ năng ${idx + 1}`}
            circleColor={themeColor}
          />
        ))}
      </div>
    </Form>
  );
};
