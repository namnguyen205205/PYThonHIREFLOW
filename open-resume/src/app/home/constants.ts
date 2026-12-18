import {
  initialEducation,
  initialProfile,
  initialProject,
  initialWorkExperience,
} from "lib/redux/resumeSlice";
import type { Resume } from "lib/redux/types";
import { deepClone } from "lib/deep-clone";

export const END_HOME_RESUME: Resume = {
  profile: {
    name: "Nguyễn Minh Anh",
    summary:
      "Kỹ sư phần mềm Backend chuyên Python FastAPI và PostgreSQL, tập trung xây dựng hệ thống tối ưu, bảo mật và tích hợp AI thực tiễn.",
    email: "minhanh.dev@gmail.com",
    phone: "0912 345 678",
    location: "Hà Nội, Việt Nam",
    url: "github.com/minhanh-dev",
  },
  workExperiences: [
    {
      company: "Công ty Cổ phần Công nghệ FPT Software",
      jobTitle: "Backend Developer (Python)",
      date: "05/2025 - Hiện tại",
      descriptions: [
        "Thiết kế và phát triển hệ thống RESTful API bằng FastAPI phục vụ hơn 5.000 lượt truy cập mỗi ngày",
        "Tối ưu câu truy vấn PostgreSQL và chỉ mục dữ liệu giúp giảm 35% thời gian phản hồi trung bình",
        "Xây dựng cơ chế xác thực JWT và phân quyền RBAC đảm bảo an toàn dữ liệu người dùng",
      ],
    },
    {
      company: "Công ty Công nghệ Viettel Digital",
      jobTitle: "Thực tập sinh Kỹ thuật Phần mềm",
      date: "06/2024 - 12/2024",
      descriptions: [
        "Tham gia xây dựng module quản lý hồ sơ và giao diện Dashboard bằng React & TypeScript",
        "Viết kiểm thử tự động (Unit Test & API Test) bằng Pytest, phát hiện sớm và khắc phục hơn 15 lỗi nghiệp vụ",
      ],
    },
  ],
  educations: [
    {
      school: "Đại học Bách Khoa Hà Nội",
      degree: "Kỹ sư Công nghệ Thông tin",
      date: "09/2021 - 06/2025",
      gpa: "3.65 / 4.0",
      descriptions: [
        "Học bổng Khuyến khích Học tập loại Giỏi 3 học kỳ liên tiếp",
        "Đồ án tốt nghiệp xuất sắc: Xây dựng nền tảng tuyển dụng thông minh HireFlow AI",
      ],
    },
  ],
  projects: [
    {
      project: "HireFlow AI - Nền tảng Tuyển dụng & Tạo CV Thông minh",
      date: "2026",
      descriptions: [
        "Phát triển hệ thống Fullstack gồm Python FastAPI, PostgreSQL, React/Next.js và tích hợp mô hình ngôn ngữ lớn (LLM) giúp tạo bản nháp CV chuẩn ATS và chấm điểm khớp JD",
      ],
    },
  ],
  skills: {
    featuredSkills: [
      { skill: "Python", rating: 5 },
      { skill: "FastAPI", rating: 4 },
      { skill: "PostgreSQL", rating: 4 },
      { skill: "TypeScript", rating: 4 },
      { skill: "React", rating: 4 },
      { skill: "Docker", rating: 3 },
    ],
    descriptions: [
      "Công nghệ: Python, FastAPI, SQLAlchemy, PostgreSQL, React, Next.js, TypeScript, Tailwind CSS, Git",
      "Kỹ năng mềm: Làm việc nhóm theo Agile/Scrum, phân tích thiết kế hệ thống, giải quyết vấn đề",
    ],
  },
  custom: {
    descriptions: [],
  },
};

export const START_HOME_RESUME: Resume = {
  profile: deepClone(initialProfile),
  workExperiences: END_HOME_RESUME.workExperiences.map(() =>
    deepClone(initialWorkExperience)
  ),
  educations: [deepClone(initialEducation)],
  projects: [deepClone(initialProject)],
  skills: {
    featuredSkills: END_HOME_RESUME.skills.featuredSkills.map((item) => ({
      skill: "",
      rating: item.rating,
    })),
    descriptions: [],
  },
  custom: {
    descriptions: [],
  },
};
